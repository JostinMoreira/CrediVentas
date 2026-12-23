-- Preserve existing rows; reject inconsistent future credit plans and serialize payments.
alter policy "Admins can read sales" on public.sales using ((select private.catalog_admin_authorized()));
alter policy "Admins can create sales" on public.sales with check ((select private.catalog_admin_authorized()));
alter policy "Admins can update sales" on public.sales using ((select private.catalog_admin_authorized())) with check ((select private.catalog_admin_authorized()));
alter policy "Admins can read sale payments" on public.sale_payments using ((select private.catalog_admin_authorized()));
drop policy "Admins can create sale payments" on public.sale_payments;
revoke insert on public.sale_payments from authenticated;

alter table public.sales add constraint sales_installments_positive_cents check (
  payment_type <> 'credito' or (total_amount - down_payment) * 100 >= installment_count
) not valid;

create or replace function public.record_sale_payment(p_sale_id uuid, p_installment integer)
returns void language plpgsql security definer set search_path = '' as $$
declare s public.sales%rowtype; paid integer; cents bigint; installment_cents bigint;
begin
  if not private.catalog_admin_authorized() then raise exception 'No autorizado' using errcode = '42501'; end if;
  select * into s from public.sales where id = p_sale_id for update;
  if not found or s.payment_type <> 'credito' then raise exception 'Venta de crédito no encontrada'; end if;
  select count(*) into paid from public.sale_payments where sale_id = s.id;
  if p_installment <> paid + 1 or p_installment > s.installment_count then raise exception 'La cuota ya fue registrada o está fuera de secuencia'; end if;
  if exists (select 1 from public.sale_payments where sale_id = s.id and installment_number > paid) then raise exception 'Existen pagos fuera de secuencia; revisar antes de continuar'; end if;
  if exists (select 1 from public.sale_payments p where p.sale_id = s.id and p.amount <> (floor(((s.total_amount - s.down_payment) * 100) / s.installment_count) + case when p.installment_number <= mod(((s.total_amount - s.down_payment) * 100)::bigint, s.installment_count) then 1 else 0 end) / 100) then raise exception 'Existen importes históricos que requieren revisión'; end if;
  cents := ((s.total_amount - s.down_payment) * 100)::bigint;
  installment_cents := (cents / s.installment_count) + case when p_installment <= (cents % s.installment_count) then 1 else 0 end;
  if installment_cents < 1 then raise exception 'El plan de pagos necesita revisión'; end if;
  insert into public.sale_payments (sale_id, installment_number, amount) values (s.id, p_installment, installment_cents::numeric / 100);
end;
$$;
revoke all on function public.record_sale_payment(uuid, integer) from public, anon;
grant execute on function public.record_sale_payment(uuid, integer) to authenticated;

create or replace function private.prevent_paid_sale_terms_change() returns trigger language plpgsql set search_path = '' as $$
begin
  if (new.payment_type, new.total_amount, new.down_payment, new.installment_count, new.first_due_date) is distinct from (old.payment_type, old.total_amount, old.down_payment, old.installment_count, old.first_due_date)
    and exists (select 1 from public.sale_payments where sale_id = old.id) then
    raise exception 'No se pueden cambiar las condiciones de una venta con pagos';
  end if;
  return new;
end;
$$;
create trigger prevent_paid_sale_terms_change before update on public.sales for each row execute function private.prevent_paid_sale_terms_change();
