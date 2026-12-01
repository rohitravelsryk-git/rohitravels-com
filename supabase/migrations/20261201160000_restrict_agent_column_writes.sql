-- Limit agent-facing direct Data API writes to the fields the portal actually edits.
-- Privileged booking state, ticket/payment state, approval status, and identity fields
-- are written only through server functions using the service role.

-- Agents may edit only their contact details, never their approval/MFA/system fields.
revoke update on table public.agents from authenticated;
grant update (contact_person, cell_number, country_code, office_address)
  on table public.agents to authenticated;

-- Agents may create only the initial booking request fields. Statuses and document
-- arrays use database defaults and cannot be supplied or forged by the browser.
revoke insert, update, delete on table public.agent_bookings from authenticated;
grant insert (agent_user_id, fare_id, fare_snapshot, seats, passenger_names, contact_phone, fare_on_demand)
  on table public.agent_bookings to authenticated;
grant update (attachments, payment_slips)
  on table public.agent_bookings to authenticated;

drop policy if exists "Agents can update their own bookings" on public.agent_bookings;
create policy "Agents can update their own booking files"
  on public.agent_bookings
  for update
  to authenticated
  using ((select auth.uid()) = agent_user_id)
  with check ((select auth.uid()) = agent_user_id);
