-- Keep the public fare projection invoker-safe: callers need column-level
-- SELECT only for the public fields, and the underlying RLS policy still applies.
grant select (
  id, origin, origin_code, destination, destination_code, airline, flight_date,
  flight_number, depart_time, arrive_time, baggage, category, price_text,
  is_featured, sort_order, flight_details, meal, seats, group_type,
  hide_fare_after_2h, auto_hide_hours, created_at, updated_at
) on public.fares to anon, authenticated;

drop policy if exists "Public can view fares" on public.fares;
create policy "Public can view fares"
  on public.fares
  for select
  to anon, authenticated
  using (is_deleted is not true);

create or replace view public.public_fares
with (security_barrier = true, security_invoker = true)
as
select
  id, origin, origin_code, destination, destination_code, airline, flight_date,
  flight_number, depart_time, arrive_time, baggage, category, price_text,
  is_featured, sort_order, flight_details, meal, seats, group_type,
  hide_fare_after_2h, auto_hide_hours, created_at, updated_at
from public.fares
where is_deleted is not true;

revoke all on public.public_fares from public;
grant select on public.public_fares to anon, authenticated;
