create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  event_code text not null default (
    'EVT-' || upper(replace(gen_random_uuid()::text, '-', ''))
  ),
  name text not null,
  venue text not null,
  category text not null,
  date timestamptz not null,
  price numeric not null,
  available_seats integer not null default 0
);

alter table public.events
  add column if not exists event_code text;

update public.events
set event_code = 'EVT-' || upper(replace(gen_random_uuid()::text, '-', ''))
where event_code is null;

alter table public.events
  alter column event_code set default (
    'EVT-' || upper(replace(gen_random_uuid()::text, '-', ''))
  ),
  alter column event_code set not null;

create unique index if not exists events_event_code_unique_idx
  on public.events (event_code);

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  event_id uuid not null references public.events(id),
  quantity integer not null,
  total_price numeric not null,
  booking_date timestamptz not null default now(),
  status text not null,
  idempotency_key text
);

create table if not exists public.booking_holds (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  event_id uuid not null references public.events(id),
  quantity integer not null,
  expires_at timestamptz not null,
  status text not null default 'held'
);

alter table public.bookings
  add column if not exists user_name text,
  add column if not exists event_snapshot jsonb;

create or replace function public.capture_booking_details()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.user_name := coalesce(nullif(auth.jwt() -> 'user_metadata' ->> 'full_name', ''), auth.jwt() ->> 'email');
  select jsonb_build_object(
    'eventCode', event_code, 'name', name, 'venue', venue, 'category', category, 'date', date
  ) into new.event_snapshot
  from public.events
  where id = new.event_id;
  return new;
end;
$$;

drop trigger if exists capture_booking_details on public.bookings;
create trigger capture_booking_details before insert on public.bookings
  for each row execute function public.capture_booking_details();

alter table public.events
  drop constraint if exists events_available_seats_nonnegative;
alter table public.events
  add constraint events_available_seats_nonnegative
  check (available_seats >= 0);

alter table public.bookings
  drop constraint if exists bookings_quantity_positive,
  drop constraint if exists bookings_total_price_nonnegative,
  drop constraint if exists bookings_status_confirmed,
  drop constraint if exists bookings_status_valid;
alter table public.bookings
  add constraint bookings_quantity_positive check (quantity > 0),
  add constraint bookings_total_price_nonnegative check (total_price >= 0),
  add constraint bookings_status_valid
  check (status in ('confirmed', 'cancelled'));

drop index if exists bookings_user_event_idempotency_key_idx;
create unique index bookings_user_event_idempotency_key_idx
  on public.bookings (user_id, event_id, idempotency_key)
  where idempotency_key is not null;

alter table public.booking_holds
  drop constraint if exists booking_holds_quantity_positive,
  drop constraint if exists booking_holds_status_valid;
alter table public.booking_holds
  add constraint booking_holds_quantity_positive check (quantity > 0),
  add constraint booking_holds_status_valid
  check (status in ('held', 'confirmed', 'cancelled', 'expired'));

alter table public.bookings enable row level security;

grant select on public.bookings to authenticated;

drop policy if exists bookings_owner_read on public.bookings;
create policy bookings_owner_read
  on public.bookings for select
  to authenticated
  using (user_id = auth.uid());

create or replace function public.book_tickets(
  p_event_id uuid,
  p_quantity integer,
  p_idempotency_key text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid;
  v_event public.events%rowtype;
  v_booking public.bookings%rowtype;
begin
  v_user_id := auth.uid();
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;
  if p_idempotency_key is not null then
    if btrim(p_idempotency_key) = '' then
      raise exception 'Invalid idempotency key';
    end if;

    select *
    into v_booking
    from public.bookings
    where user_id = v_user_id
      and event_id = p_event_id
      and idempotency_key = p_idempotency_key;

    if found then
      return to_jsonb(v_booking);
    end if;
  end if;
  if p_quantity is null or p_quantity <= 0 or trunc(p_quantity::numeric) <> p_quantity then
    raise exception 'Quantity must be a positive whole number';
  end if;

  select *
  into v_event
  from public.events
  where id = p_event_id
  for update;

  if not found then
    raise exception 'Event not found';
  end if;
  if v_event.date <= clock_timestamp() then
    raise exception 'Cannot book tickets for a past event';
  end if;
  update public.booking_holds
  set status = 'expired'
  where event_id = v_event.id
    and status = 'held'
    and expires_at <= clock_timestamp();

  update public.events
  set available_seats = available_seats - p_quantity
  where id = v_event.id
    and date > clock_timestamp()
    and available_seats - coalesce((
      select sum(quantity)
      from public.booking_holds
      where event_id = v_event.id
        and status = 'held'
    ), 0) >= p_quantity;

  if not found then
    if v_event.date <= clock_timestamp() then
      raise exception 'Cannot book tickets for a past event';
    end if;
    raise exception 'Requested quantity exceeds available seats';
  end if;

  insert into public.bookings (
    user_id,
    event_id,
    quantity,
    total_price,
    booking_date,
    status,
    idempotency_key
  )
  values (
    v_user_id,
    v_event.id,
    p_quantity,
    v_event.price * p_quantity,
    clock_timestamp(),
    'confirmed',
    p_idempotency_key
  )
  returning * into v_booking;

  return to_jsonb(v_booking);
end;
$$;

revoke all on function public.book_tickets(uuid, integer, text) from public;
grant execute on function public.book_tickets(uuid, integer, text) to authenticated;

alter table public.booking_holds enable row level security;

grant select on public.booking_holds to authenticated;

drop policy if exists booking_holds_owner_read on public.booking_holds;
create policy booking_holds_owner_read
  on public.booking_holds for select
  to authenticated
  using (user_id = auth.uid());

create or replace function public.hold_tickets(
  p_event_id uuid,
  p_quantity integer
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid;
  v_event public.events%rowtype;
  v_hold public.booking_holds%rowtype;
begin
  v_user_id := auth.uid();
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;
  if p_quantity is null or p_quantity <= 0 or trunc(p_quantity::numeric) <> p_quantity then
    raise exception 'Quantity must be a positive whole number';
  end if;

  select *
  into v_event
  from public.events
  where id = p_event_id
  for update;

  if not found then
    raise exception 'Event not found';
  end if;
  if v_event.date <= clock_timestamp() then
    raise exception 'Cannot hold tickets for a past event';
  end if;

  update public.booking_holds
  set status = 'expired'
  where event_id = v_event.id
    and status = 'held'
    and expires_at <= clock_timestamp();

  update public.events
  set available_seats = available_seats
  where id = v_event.id
    and date > clock_timestamp()
    and available_seats - coalesce((
      select sum(quantity)
      from public.booking_holds
      where event_id = v_event.id
        and status = 'held'
    ), 0) >= p_quantity;

  if not found then
    if v_event.date <= clock_timestamp() then
      raise exception 'Cannot hold tickets for a past event';
    end if;
    raise exception 'Requested quantity exceeds available seats';
  end if;

  insert into public.booking_holds (
    user_id,
    event_id,
    quantity,
    expires_at,
    status
  )
  values (
    v_user_id,
    v_event.id,
    p_quantity,
    clock_timestamp() + interval '10 minutes',
    'held'
  )
  returning * into v_hold;

  return to_jsonb(v_hold);
end;
$$;

create or replace function public.confirm_ticket_hold(
  p_hold_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid;
  v_hold public.booking_holds%rowtype;
  v_event public.events%rowtype;
  v_booking public.bookings%rowtype;
begin
  v_user_id := auth.uid();
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  select *
  into v_hold
  from public.booking_holds
  where id = p_hold_id
  for update;

  if not found or v_hold.user_id <> v_user_id then
    raise exception 'Ticket hold not found';
  end if;
  if v_hold.status <> 'held' then
    raise exception 'Ticket hold is no longer active';
  end if;
  select *
  into v_event
  from public.events
  where id = v_hold.event_id
  for update;

  if v_event.date <= clock_timestamp() then
    raise exception 'Cannot book tickets for a past event';
  end if;
  if v_hold.expires_at <= clock_timestamp() then
    raise exception 'Ticket hold has expired';
  end if;
  update public.events
  set available_seats = available_seats - v_hold.quantity
  where id = v_event.id
    and date > clock_timestamp()
    and v_hold.expires_at > clock_timestamp()
    and available_seats >= v_hold.quantity;

  if not found then
    if v_event.date <= clock_timestamp() then
      raise exception 'Cannot book tickets for a past event';
    end if;
    if v_hold.expires_at <= clock_timestamp() then
      raise exception 'Ticket hold has expired';
    end if;
    raise exception 'Requested quantity exceeds available seats';
  end if;

  insert into public.bookings (
    user_id,
    event_id,
    quantity,
    total_price,
    booking_date,
    status
  )
  values (
    v_user_id,
    v_event.id,
    v_hold.quantity,
    v_event.price * v_hold.quantity,
    clock_timestamp(),
    'confirmed'
  )
  returning * into v_booking;

  update public.booking_holds
  set status = 'confirmed'
  where id = v_hold.id;

  return to_jsonb(v_booking);
end;
$$;

create or replace function public.cancel_ticket_hold(
  p_hold_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid;
  v_hold public.booking_holds%rowtype;
begin
  v_user_id := auth.uid();
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  select *
  into v_hold
  from public.booking_holds
  where id = p_hold_id
  for update;

  if not found or v_hold.user_id <> v_user_id then
    raise exception 'Ticket hold not found';
  end if;
  if v_hold.status <> 'held' then
    raise exception 'Ticket hold is no longer active';
  end if;

  update public.booking_holds
  set status = 'cancelled'
  where id = v_hold.id;

  select * into v_hold
  from public.booking_holds
  where id = p_hold_id;

  return to_jsonb(v_hold);
end;
$$;

revoke all on function public.hold_tickets(uuid, integer) from public;
revoke all on function public.confirm_ticket_hold(uuid) from public;
revoke all on function public.cancel_ticket_hold(uuid) from public;
grant execute on function public.hold_tickets(uuid, integer) to authenticated;
grant execute on function public.confirm_ticket_hold(uuid) to authenticated;
grant execute on function public.cancel_ticket_hold(uuid) to authenticated;

create or replace function public.add_event_seats(
  p_event_id uuid,
  p_seats integer
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_event public.events%rowtype;
begin
  if (auth.jwt() -> 'app_metadata' ->> 'role') is distinct from 'ADMIN' then
    raise exception 'Insufficient permissions';
  end if;
  if p_seats is null or p_seats <= 0 or trunc(p_seats::numeric) <> p_seats then
    raise exception 'Seats must be a positive whole number';
  end if;

  select *
  into v_event
  from public.events
  where id = p_event_id
  for update;

  if not found then
    raise exception 'Event not found';
  end if;

  update public.events
  set available_seats = available_seats + p_seats
  where id = p_event_id
  returning * into v_event;

  return to_jsonb(v_event);
end;
$$;

create or replace function public.cancel_booking(
  p_booking_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid;
  v_event_id uuid;
  v_event public.events%rowtype;
  v_booking public.bookings%rowtype;
begin
  v_user_id := auth.uid();
  if v_user_id is null then
    raise exception using
      errcode = 'P1007',
      message = 'Authentication required';
  end if;

  -- Read without locking to preserve the event-before-booking lock order.
  select event_id
  into v_event_id
  from public.bookings
  where id = p_booking_id;

  if not found then
    raise exception using
      errcode = 'P1001',
      message = 'Booking not found';
  end if;

  select *
  into v_event
  from public.events
  where id = v_event_id
  for update;

  if not found then
    raise exception using
      errcode = 'P1005',
      message = 'Event not found';
  end if;

  select *
  into v_booking
  from public.bookings
  where id = p_booking_id
  for update;

  if not found then
    raise exception using
      errcode = 'P1001',
      message = 'Booking not found';
  end if;
  if v_booking.event_id <> v_event_id then
    raise exception using
      errcode = 'P1006',
      message = 'Booking event changed; retry cancellation';
  end if;
  if v_booking.user_id <> v_user_id then
    raise exception using
      errcode = 'P1002',
      message = 'Cannot cancel another user booking';
  end if;
  if v_booking.status <> 'confirmed' then
    raise exception using
      errcode = 'P1004',
      message = 'Booking is not confirmed';
  end if;
  if v_event.date <= clock_timestamp() then
    raise exception using
      errcode = 'P1003',
      message = 'Event has already started';
  end if;

  update public.bookings
  set status = 'cancelled'
  where id = v_booking.id
    and user_id = v_user_id
    and status = 'confirmed'
  returning * into v_booking;

  if not found then
    raise exception using
      errcode = 'P1004',
      message = 'Booking is not confirmed';
  end if;

  update public.events
  set available_seats = available_seats + v_booking.quantity
  where id = v_event.id
  returning id into v_event_id;

  if not found then
    raise exception using
      errcode = 'P1005',
      message = 'Event not found';
  end if;

  return to_jsonb(v_booking);
end;
$$;

revoke all on function public.add_event_seats(uuid, integer) from public;
revoke all on function public.cancel_booking(uuid) from public;
grant execute on function public.add_event_seats(uuid, integer) to authenticated;
grant execute on function public.cancel_booking(uuid) to authenticated;

alter table public.events
  drop constraint if exists events_name_not_blank,
  drop constraint if exists events_venue_not_blank,
  drop constraint if exists events_category_not_blank,
  drop constraint if exists events_price_nonnegative,
  drop constraint if exists events_category_allowed;

alter table public.events
  add constraint events_name_not_blank check (length(btrim(name)) > 0),
  add constraint events_venue_not_blank check (length(btrim(venue)) > 0),
  add constraint events_category_not_blank check (length(btrim(category)) > 0),
  add constraint events_price_nonnegative check (price >= 0),
  add constraint events_category_allowed
    check (category in ('concert', 'conference', 'sports', 'theatre'));

alter table public.events enable row level security;

grant select on public.events to anon, authenticated;
revoke insert, update on public.events from authenticated;
grant insert (id, name, venue, category, date, price, available_seats),
      update (id, name, venue, category, date, price, available_seats)
  on public.events to authenticated;
grant delete on public.events to authenticated;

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
