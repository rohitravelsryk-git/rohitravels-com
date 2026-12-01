-- Make login email verification an agent-controlled preference.
-- Booking confirmation OTP is handled separately and is not changed by this migration.
alter table public.agents
  add column if not exists mfa_enabled boolean not null default true;

create or replace function private.agent_mfa_verified()
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public, auth, private
as $$
  select
    exists (
      select 1
      from public.agents a
      where a.user_id = (select auth.uid())
        and a.mfa_enabled = false
    )
    or exists (
      select 1
      from public.agent_mfa_sessions s
      where s.user_id = (select auth.uid())
        and s.session_id = ((select auth.jwt()) ->> 'session_id')
        and s.expires_at > now()
    );
$$;

revoke all on function private.agent_mfa_verified() from public, anon, service_role;
grant execute on function private.agent_mfa_verified() to authenticated;

-- The profile must remain readable/editable so an agent can manage this setting.
-- Sensitive agent fields remain protected by the existing column-level grants.
drop policy if exists "Agents can view their own profile after MFA" on public.agents;
create policy "Agents can view their own profile"
  on public.agents for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Agents can update their own profile after MFA" on public.agents;
create policy "Agents can update their own profile"
  on public.agents for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Booking, ledger, and private-file policies continue calling agent_mfa_verified():
-- they require a verified login when mfa_enabled is on, and permit password
-- sessions only when the agent has deliberately disabled login email verification.
