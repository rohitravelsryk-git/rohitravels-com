-- Booking creation must pass the signed booking-grant server flow.
-- Agents may not insert rows directly through PostgREST.
revoke insert on table public.agent_bookings from authenticated;
drop policy if exists "Agents can create their own bookings" on public.agent_bookings;
