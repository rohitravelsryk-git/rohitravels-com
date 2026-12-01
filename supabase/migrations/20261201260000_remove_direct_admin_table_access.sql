-- Remove direct Supabase Auth admin access. Admin workflows use the server-only
-- service-role client after the ROHI admin OTP session has been verified.
drop policy if exists airline_contacts_admin_all on public.airline_contacts;
drop policy if exists vendor_ledger_admin_all on public.vendor_ledger;
drop policy if exists vendors_admin_all on public.vendors;

revoke all on table public.airline_contacts from public, anon, authenticated;
revoke all on table public.vendor_ledger from public, anon, authenticated;
revoke all on table public.vendors from public, anon, authenticated;
