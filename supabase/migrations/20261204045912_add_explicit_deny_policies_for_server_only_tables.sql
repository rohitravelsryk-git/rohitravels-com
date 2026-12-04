-- Keep server-only tables explicitly inaccessible to browser API roles.
-- RLS was already enabled and had no policies (default deny); these restrictive
-- policies preserve that behavior while making the deny rule explicit.
-- service_role server functions continue to operate with their existing bypass.
create policy "deny_direct_api_access" on public.accounts_book_accounts as restrictive for all to anon, authenticated using (false) with check (false);
create policy "deny_direct_api_access" on public.accounts_book_services as restrictive for all to anon, authenticated using (false) with check (false);
create policy "deny_direct_api_access" on public.accounts_book_transaction_sync_jobs as restrictive for all to anon, authenticated using (false) with check (false);
create policy "deny_direct_api_access" on public.accounts_book_transactions as restrictive for all to anon, authenticated using (false) with check (false);
create policy "deny_direct_api_access" on public.admin_credentials as restrictive for all to anon, authenticated using (false) with check (false);
create policy "deny_direct_api_access" on public.admin_password_resets as restrictive for all to anon, authenticated using (false) with check (false);
create policy "deny_direct_api_access" on public.agent_mfa_sessions as restrictive for all to anon, authenticated using (false) with check (false);
create policy "deny_direct_api_access" on public.airline_ledger_agents as restrictive for all to anon, authenticated using (false) with check (false);
create policy "deny_direct_api_access" on public.airline_ledger_airlines as restrictive for all to anon, authenticated using (false) with check (false);
create policy "deny_direct_api_access" on public.airline_ledger_audit as restrictive for all to anon, authenticated using (false) with check (false);
create policy "deny_direct_api_access" on public.airline_ledger_google_sync as restrictive for all to anon, authenticated using (false) with check (false);
create policy "deny_direct_api_access" on public.airline_ledger_meta as restrictive for all to anon, authenticated using (false) with check (false);
create policy "deny_direct_api_access" on public.airline_ledger_transactions as restrictive for all to anon, authenticated using (false) with check (false);
create policy "deny_direct_api_access" on public.b2b_sticky_notes as restrictive for all to anon, authenticated using (false) with check (false);
create policy "deny_direct_api_access" on public.marketing_campaigns as restrictive for all to anon, authenticated using (false) with check (false);
create policy "deny_direct_api_access" on public.queries as restrictive for all to anon, authenticated using (false) with check (false);
create policy "deny_direct_api_access" on public.rohi_financial_backup_meta as restrictive for all to anon, authenticated using (false) with check (false);
create policy "deny_direct_api_access" on public.rohi_financial_backup_sync as restrictive for all to anon, authenticated using (false) with check (false);
create policy "deny_direct_api_access" on public.security_rate_limits as restrictive for all to anon, authenticated using (false) with check (false);
