-- Keep base fare rows server-only. The explicit security-barrier view is the
-- only public projection and contains no vendor costs, vendor identity, or PNR.
revoke select (
  id, origin, origin_code, destination, destination_code, airline, flight_date,
  flight_number, depart_time, arrive_time, baggage, category, price_text,
  is_featured, sort_order, flight_details, meal, seats, group_type,
  hide_fare_after_2h, auto_hide_hours, created_at, updated_at
) on public.fares from anon, authenticated;
revoke select on table public.fares from anon, authenticated;
drop policy if exists "Public can view fares" on public.fares;

create or replace view public.public_fares
with (security_barrier = true)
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
