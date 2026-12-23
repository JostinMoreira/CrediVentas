-- Broadcast only an invalidation, never product or hidden-row data.
create or replace function private.notify_catalog_changed() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform realtime.send('{}'::jsonb, 'changed', 'catalog-invalidation', false);
  return null;
end;
$$;
revoke all on function private.notify_catalog_changed() from public, anon, authenticated;
create trigger notify_catalog_changed after insert or update or delete on public.productos
  for each statement execute function private.notify_catalog_changed();
