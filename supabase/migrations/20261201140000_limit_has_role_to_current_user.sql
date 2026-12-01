-- Prevent authenticated users from probing another user's role membership.
-- RLS policies call this helper with auth.uid(), so self-only evaluation preserves
-- the intended admin policy behavior while closing cross-user role enumeration.
create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select auth.uid() = _user_id
     and exists (
       select 1 from public.user_roles
       where user_id = _user_id and role = _role
     );
$$;
revoke all on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;
