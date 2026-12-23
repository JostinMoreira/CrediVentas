-- Public filters use curated groups while product rows keep their existing category names.
create or replace function public.catalog_products(
  search_term text default '', category_name text default null,
  active_only boolean default true, featured_only boolean default false
) returns setof public.productos language sql stable security invoker set search_path = ''
as $body$
  select p.* from public.productos p
  where (not active_only or p.estado = 'Activo')
    and (
      category_name is null
      or (category_name = 'Electrodomésticos' and public.normalize_catalog_text(p.categoria) like '%electrodomest%')
      or (category_name = 'Tecnología' and public.normalize_catalog_text(p.categoria) like '%tecnolog%')
      or (category_name = 'Celulares' and (public.normalize_catalog_text(p.categoria) like '%celular%' or public.normalize_catalog_text(p.categoria) like '%telefono%' or public.normalize_catalog_text(p.categoria) like '%smartphone%'))
      or (category_name = 'Otros' and public.normalize_catalog_text(p.categoria) not like '%electrodomest%'
        and public.normalize_catalog_text(p.categoria) not like '%tecnolog%'
        and public.normalize_catalog_text(p.categoria) not like '%celular%'
        and public.normalize_catalog_text(p.categoria) not like '%telefono%'
        and public.normalize_catalog_text(p.categoria) not like '%smartphone%')
    )
    and (not featured_only or p.destacado)
    and (coalesce(btrim(search_term), '') = '' or p.search_text like
      '%' || replace(replace(replace(public.normalize_catalog_text(left(search_term, 120)),
        chr(92), chr(92)||chr(92)), '%', chr(92)||'%'), '_', chr(92)||'_') || '%');
$body$;
