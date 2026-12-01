-- Prevent agents from pointing their booking file metadata at another agent's
-- private storage objects. The service role is trusted because server functions
-- validate identity and business state before making privileged changes.
create or replace function public.enforce_agent_booking_file_owner()
returns trigger
language plpgsql
security invoker
set search_path = pg_catalog, public, auth
as $$
declare
  v_item jsonb;
  v_path text;
  v_uid text;
begin
  if auth.role() = 'service_role' then
    return new;
  end if;

  v_uid := auth.uid()::text;
  if v_uid is null then
    raise exception 'Authentication required to change booking files'
      using errcode = '42501';
  end if;

  if jsonb_typeof(coalesce(new.attachments, '[]'::jsonb)) <> 'array'
     or jsonb_typeof(coalesce(new.payment_slips, '[]'::jsonb)) <> 'array' then
    raise exception 'Booking file metadata must be an array'
      using errcode = '22023';
  end if;

  for v_item in
    select value from jsonb_array_elements(coalesce(new.attachments, '[]'::jsonb))
    union all
    select value from jsonb_array_elements(coalesce(new.payment_slips, '[]'::jsonb))
  loop
    v_path := v_item ->> 'path';
    if v_path is null
       or v_path !~ ('^' || v_uid || '/')
       or v_path ~ '(^|/)\.\.(/|$)'
       or left(v_path, 1) = '/' then
      raise exception 'Booking files must belong to the signed-in agent'
        using errcode = '42501';
    end if;
  end loop;

  return new;
end;
$$;

revoke all on function public.enforce_agent_booking_file_owner() from public, anon, authenticated;

drop trigger if exists agent_booking_file_owner_guard on public.agent_bookings;
create trigger agent_booking_file_owner_guard
before update of attachments, payment_slips
on public.agent_bookings
for each row
execute function public.enforce_agent_booking_file_owner();
