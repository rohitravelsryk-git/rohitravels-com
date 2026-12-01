-- Replace the security-definer view with a physically separate public projection table.
-- This avoids exposing the private fares table while keeping the public projection RLS-safe.
drop view if exists public.public_fares;

create table if not exists public.public_fares (
  id uuid primary key,
  origin text not null,
  origin_code text not null,
  destination text not null,
  destination_code text not null,
  airline text not null,
  flight_date text not null,
  flight_number text,
  depart_time text,
  arrive_time text,
  baggage text,
  category text not null,
  price_text text not null,
  is_featured boolean not null,
  sort_order integer not null,
  flight_details text,
  meal text,
  seats text,
  group_type text not null,
  hide_fare_after_2h boolean,
  auto_hide_hours integer,
  created_at timestamptz not null,
  updated_at timestamptz not null
);

alter table public.public_fares enable row level security;
revoke all on public.public_fares from public, anon, authenticated;
grant select on public.public_fares to anon, authenticated;
drop policy if exists public_fares_read_all on public.public_fares;
create policy public_fares_read_all
  on public.public_fares for select to anon, authenticated
  using (true);

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create or replace function private.sync_public_fare_projection()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public, private
as $$
begin
  if tg_op = 'DELETE' then
    delete from public.public_fares where id = old.id;
    return old;
  end if;

  if new.is_deleted is true then
    delete from public.public_fares where id = new.id;
    return new;
  end if;

  insert into public.public_fares (
    id, origin, origin_code, destination, destination_code, airline, flight_date,
    flight_number, depart_time, arrive_time, baggage, category, price_text,
    is_featured, sort_order, flight_details, meal, seats, group_type,
    hide_fare_after_2h, auto_hide_hours, created_at, updated_at
  ) values (
    new.id, new.origin, new.origin_code, new.destination, new.destination_code,
    new.airline, new.flight_date, new.flight_number, new.depart_time, new.arrive_time,
    new.baggage, new.category, new.price_text, new.is_featured, new.sort_order,
    new.flight_details, new.meal, new.seats, new.group_type,
    new.hide_fare_after_2h, new.auto_hide_hours, new.created_at, new.updated_at
  )
  on conflict (id) do update set
    origin = excluded.origin,
    origin_code = excluded.origin_code,
    destination = excluded.destination,
    destination_code = excluded.destination_code,
    airline = excluded.airline,
    flight_date = excluded.flight_date,
    flight_number = excluded.flight_number,
    depart_time = excluded.depart_time,
    arrive_time = excluded.arrive_time,
    baggage = excluded.baggage,
    category = excluded.category,
    price_text = excluded.price_text,
    is_featured = excluded.is_featured,
    sort_order = excluded.sort_order,
    flight_details = excluded.flight_details,
    meal = excluded.meal,
    seats = excluded.seats,
    group_type = excluded.group_type,
    hide_fare_after_2h = excluded.hide_fare_after_2h,
    auto_hide_hours = excluded.auto_hide_hours,
    created_at = excluded.created_at,
    updated_at = excluded.updated_at;
  return new;
end;
$$;

revoke all on function private.sync_public_fare_projection() from public, anon, authenticated, service_role;

drop trigger if exists sync_public_fare_projection on public.fares;
create trigger sync_public_fare_projection
after insert or update or delete on public.fares
for each row execute function private.sync_public_fare_projection();

-- Initial one-time population of the public projection.
insert into public.public_fares (
  id, origin, origin_code, destination, destination_code, airline, flight_date,
  flight_number, depart_time, arrive_time, baggage, category, price_text,
  is_featured, sort_order, flight_details, meal, seats, group_type,
  hide_fare_after_2h, auto_hide_hours, created_at, updated_at
)
select
  id, origin, origin_code, destination, destination_code, airline, flight_date,
  flight_number, depart_time, arrive_time, baggage, category, price_text,
  is_featured, sort_order, flight_details, meal, seats, group_type,
  hide_fare_after_2h, auto_hide_hours, created_at, updated_at
from public.fares
where is_deleted is not true
on conflict (id) do update set
  origin = excluded.origin,
  origin_code = excluded.origin_code,
  destination = excluded.destination,
  destination_code = excluded.destination_code,
  airline = excluded.airline,
  flight_date = excluded.flight_date,
  flight_number = excluded.flight_number,
  depart_time = excluded.depart_time,
  arrive_time = excluded.arrive_time,
  baggage = excluded.baggage,
  category = excluded.category,
  price_text = excluded.price_text,
  is_featured = excluded.is_featured,
  sort_order = excluded.sort_order,
  flight_details = excluded.flight_details,
  meal = excluded.meal,
  seats = excluded.seats,
  group_type = excluded.group_type,
  hide_fare_after_2h = excluded.hide_fare_after_2h,
  auto_hide_hours = excluded.auto_hide_hours,
  created_at = excluded.created_at,
  updated_at = excluded.updated_at;
