-- These operational ticket tables are service-role-only.
-- Their RLS policies intentionally grant no browser-role access.
revoke all privileges on table public.group_tickets, public.ticket_notifications
  from anon, authenticated;
