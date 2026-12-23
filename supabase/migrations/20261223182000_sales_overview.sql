-- Bound the amount of private data returned to the browser and calculate totals in the database.
create or replace function public.sales_overview(p_page integer default 0, p_search text default '', p_filter text default 'Todos')
returns jsonb language sql stable security invoker set search_path = '' as $$
  with base as (
    select s.*, coalesce(p.paid_count, 0)::integer as paid_count,
      case when s.payment_type = 'credito' and coalesce(p.paid_count, 0) < s.installment_count
        then (s.first_due_date + make_interval(months => coalesce(p.paid_count, 0)::integer))::date end as next_due
    from public.sales s
    left join lateral (select count(*) as paid_count from public.sale_payments where sale_id = s.id) p on true
  ), classified as (
    select b.*, case when b.payment_type = 'contado' then 'Contado'
      when b.next_due < (now() at time zone 'America/Guayaquil')::date then 'Vencido' else 'Al día' end as status
    from base b
  ), filtered as (
    select * from classified c where (p_filter = 'Todos' or c.status = p_filter)
      and (coalesce(btrim(p_search), '') = '' or position(lower(left(btrim(p_search), 120)) in lower(concat_ws(' ', c.customer_name, c.product_name, c.model, c.serial_number))) > 0)
  ), page_rows as (
    select * from filtered order by sold_at desc, id asc offset greatest(coalesce(p_page, 0), 0) * 50 limit 50
  )
  select jsonb_build_object(
    'rows', coalesce((select jsonb_agg(to_jsonb(page_rows) order by sold_at desc, id asc) from page_rows), '[]'::jsonb),
    'total', (select count(*) from filtered),
    'summary', (select jsonb_build_object('total', count(*), 'credit', count(*) filter (where payment_type='credito'),
      'current', count(*) filter (where status='Al día'), 'overdue', count(*) filter (where status='Vencido')) from classified)
  );
$$;
revoke all on function public.sales_overview(integer, text, text) from public, anon;
grant execute on function public.sales_overview(integer, text, text) to authenticated;
