-- Do not expose vendor costs, vendor identities, or PNR values through the public Data API.
-- Public and agent clients read a deliberately limited view; privileged server functions
-- continue to read the base table with service_role.
create or replace view public.public_fares
with (security_barrier = true)
as
select
  id,
  origin,
  origin_code,
  destination,
  destination_code,
  airline,
  flight_date,
  flight_number,
  depart_time,
  arrive_time,
  baggage,
  category,
  price_text,
  is_featured,
  sort_order,
  flight_details,
  meal,
  seats,
  group_type,
  hide_fare_after_2h,
  auto_hide_hours,
  created_at,
  updated_at
from public.fares
where is_deleted is not true;

revoke all on public.public_fares from public;
grant select on public.public_fares to anon, authenticated;

drop policy if exists "Public can view fares" on public.fares;
revoke select on table public.fares from anon, authenticated;
