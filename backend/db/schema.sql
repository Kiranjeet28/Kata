create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  venue text not null,
  category text not null,
  date timestamptz not null,
  price numeric not null,
  available_seats integer not null default 0
);

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  event_id uuid not null references public.events(id),
  quantity integer not null,
  total_price numeric not null,
  booking_date timestamptz not null default now(),
  status text not null
);

alter table public.events
  drop constraint if exists events_name_not_blank,
  drop constraint if exists events_venue_not_blank,
  drop constraint if exists events_category_not_blank,
  drop constraint if exists events_price_nonnegative;

alter table public.events
  add constraint events_name_not_blank check (length(btrim(name)) > 0),
  add constraint events_venue_not_blank check (length(btrim(venue)) > 0),
  add constraint events_category_not_blank check (length(btrim(category)) > 0),
  add constraint events_price_nonnegative check (price >= 0);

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

create extension if not exists pg_trgm;

create index if not exists events_date_idx
  on public.events (date);
create index if not exists events_venue_date_idx
  on public.events (venue, date);
create index if not exists events_category_date_idx
  on public.events (category, date);
create index if not exists events_price_date_idx
  on public.events (price, date);
create index if not exists events_name_trgm_idx
  on public.events using gin (name gin_trgm_ops);