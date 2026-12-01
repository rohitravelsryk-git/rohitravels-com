-- Allow agent data access only from a session issued after the server verifies email OTP.
create table if not exists public.agent_mfa_sessions (
  session_id text primary key,
  user_id uuid not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
alter table public.agent_mfa_sessions enable row level security;
revoke all on public.agent_mfa_sessions from public, anon, authenticated;
grant all on public.agent_mfa_sessions to service_role;

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create or replace function private.agent_mfa_verified()
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public, auth, private
as $$
  select exists (
    select 1
    from public.agent_mfa_sessions s
    where s.user_id = (select auth.uid())
      and s.session_id = ((select auth.jwt()) ->> 'session_id')
      and s.expires_at > now()
  );
$$;
revoke all on function private.agent_mfa_verified() from public, anon, service_role;
grant execute on function private.agent_mfa_verified() to authenticated;

-- Agent profile access requires an OTP-approved Supabase session.
drop policy if exists "Agents can view their own profile" on public.agents;
create policy "Agents can view their own profile after MFA"
  on public.agents for select to authenticated
  using ((select auth.uid()) = user_id and private.agent_mfa_verified());

drop policy if exists "Agents can update their own profile" on public.agents;
create policy "Agents can update their own profile after MFA"
  on public.agents for update to authenticated
  using ((select auth.uid()) = user_id and private.agent_mfa_verified())
  with check ((select auth.uid()) = user_id and private.agent_mfa_verified());

-- Booking reads and permitted file-metadata updates require the approved session.
drop policy if exists "Agents can view their own bookings" on public.agent_bookings;
create policy "Agents can view their own bookings after MFA"
  on public.agent_bookings for select to authenticated
  using ((select auth.uid()) = agent_user_id and private.agent_mfa_verified());

drop policy if exists "Agents can update their own booking files" on public.agent_bookings;
create policy "Agents can update their own booking files after MFA"
  on public.agent_bookings for update to authenticated
  using ((select auth.uid()) = agent_user_id and private.agent_mfa_verified())
  with check ((select auth.uid()) = agent_user_id and private.agent_mfa_verified());

drop policy if exists "Agents can delete their own bookings" on public.agent_bookings;
revoke select on table public.agent_bookings from anon;
grant select on table public.agent_bookings to authenticated;

-- Manual ledger rows are visible only to an OTP-approved owning agent.
-- Admins access these through server-only service-role functions.
drop policy if exists "Admins have full access to manual entries" on public.ledger_manual_entries;
drop policy if exists "Agents can see their own manual entries" on public.ledger_manual_entries;
create policy "Agents can see their own manual entries after MFA"
  on public.ledger_manual_entries for select to authenticated
  using (agent_user_id = (select auth.uid()) and private.agent_mfa_verified());
revoke insert, update, delete on table public.ledger_manual_entries from authenticated;
grant select on table public.ledger_manual_entries to authenticated;

-- Private booking documents are accessible only to the owning agent after MFA.
-- Admins and background jobs use server-only service_role signed URLs.
drop policy if exists booking_attachments_owner_insert on storage.objects;
create policy booking_attachments_owner_insert
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'booking-attachments'
    and (storage.foldername(name))[1] = auth.uid()::text
    and private.agent_mfa_verified()
  );

drop policy if exists booking_attachments_owner_select on storage.objects;
create policy booking_attachments_owner_select
  on storage.objects for select to authenticated
  using (
    bucket_id = 'booking-attachments'
    and (storage.foldername(name))[1] = auth.uid()::text
    and private.agent_mfa_verified()
  );

drop policy if exists booking_attachments_owner_delete on storage.objects;
create policy booking_attachments_owner_delete
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'booking-attachments'
    and (storage.foldername(name))[1] = auth.uid()::text
    and private.agent_mfa_verified()
  );

drop policy if exists booking_attachments_owner_update on storage.objects;
create policy booking_attachments_owner_update
  on storage.objects for update to authenticated
  using (
    bucket_id = 'booking-attachments'
    and (storage.foldername(name))[1] = auth.uid()::text
    and private.agent_mfa_verified()
  )
  with check (
    bucket_id = 'booking-attachments'
    and (storage.foldername(name))[1] = auth.uid()::text
    and private.agent_mfa_verified()
  );
