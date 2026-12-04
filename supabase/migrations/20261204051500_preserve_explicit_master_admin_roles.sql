-- Preserve the two established master-admin identities as explicit database roles.
-- The application no longer trusts hardcoded email addresses as admin proof.
insert into public.user_roles (user_id, role)
select u.id, 'admin'::public.app_role
from auth.users u
where lower(u.email) in ('arsiteslogin@gmail.com', 'rohitravels@gmail.com')
  and not exists (
    select 1
    from public.user_roles r
    where r.user_id = u.id
      and r.role = 'admin'::public.app_role
  );
