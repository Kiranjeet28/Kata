create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  venue text not null,
  category text not null,
  date timestamptz not null,
  price numeric not null
);

alter table public.events enable row level security;

grant select on public.events to anon, authenticated;
grant insert, update, delete on public.events to authenticated;

drop policy if exists events_public_read on public.events;
create policy events_public_read
  on public.events for select
  to anon, authenticated
  using (true);

drop policy if exists events_admin_insert on public.events;
create policy events_admin_insert
  on public.events for insert
  to authenticated
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'ADMIN');

drop policy if exists events_admin_update on public.events;
create policy events_admin_update
  on public.events for update
  to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'ADMIN')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'ADMIN');

drop policy if exists events_admin_delete on public.events;
create policy events_admin_delete
  on public.events for delete
  to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'ADMIN');