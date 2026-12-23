begin;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated","app_metadata":{"is_admin":true},"aal":"aal2"}', true);
insert into public.sales (id, customer_name, product_name, payment_type, payment_method, total_amount, down_payment, installment_count, first_due_date)
values ('00000000-0000-4000-8000-000000000002', 'Prueba', 'Prueba', 'credito', 'efectivo', 1, 0, 3, '2030-01-01');
set local role authenticated;
select public.record_sale_payment('00000000-0000-4000-8000-000000000002', 1);
select public.record_sale_payment('00000000-0000-4000-8000-000000000002', 2);
select public.record_sale_payment('00000000-0000-4000-8000-000000000002', 3);
do $$
declare total numeric; amounts numeric[]; overview jsonb;
begin
  select sum(amount), array_agg(amount order by installment_number) into total, amounts from public.sale_payments where sale_id = '00000000-0000-4000-8000-000000000002';
  if total <> 1 or amounts <> array[0.34, 0.33, 0.33]::numeric[] then raise exception 'Distribución incorrecta'; end if;
  overview := public.sales_overview(0, 'Prueba', 'Todos');
  if jsonb_array_length(overview -> 'rows') < 1 or not exists (select 1 from jsonb_array_elements(overview -> 'rows') item where item ->> 'id' = '00000000-0000-4000-8000-000000000002' and (item ->> 'paid_count')::integer = 3) then raise exception 'Resumen incorrecto'; end if;
  begin
    perform public.record_sale_payment('00000000-0000-4000-8000-000000000002', 3);
    raise exception 'La cuota duplicada fue aceptada';
  exception when raise_exception then
    if sqlerrm = 'La cuota duplicada fue aceptada' then raise; end if;
  end;
end;
$$;
reset role;
rollback;
