# ROHI Security Hardening Record

Audit date: 2026-12-01
Repository: `rohitravelsryk-git/rohitravels-com`
Supabase project: `zxcenmkxxshnlawnwans`

## Implemented

- Enabled and verified RLS on all 40 public tables.
- Kept 16 server-managed tables deny-by-default: anon and authenticated have no SELECT, INSERT, or UPDATE grants; the server's service role is the only application access path.
- Added a self-only SELECT policy for `user_roles` and changed `has_role()` to SECURITY INVOKER. Anonymous execution is revoked.
- Added an atomic, database-backed rate limiter for agent registration, admin/staff/agent password login, OTP delivery and verification, admin password checks, password reset, and destructive reset password checks. Bucket identifiers are HMACed with a server-only secret.
- Required email OTP verification for admin, staff, and all B2B agent logins. OTP hashes are HMACed with the server-only session secret.
- Increased new agent and admin password changes/resets to a 12-character minimum and added input length bounds to agent registration.
- Hardened agent approval links: 24-hour expiry, signature verification, single-use pending-state transition, GET-only confirmation display, POST-only state change, escaped HTML output.
- Hardened the airline sync hook: secret is accepted only in a request header, never in the URL, and is compared in constant time.
- Replaced the vulnerable SheetJS `xlsx` dependency and its remaining exports with ExcelJS.
- Refreshed Bun and npm lockfiles and added dependency overrides for patched transitive packages.
- The latest dependency audit reported **0 vulnerabilities** at the time of the security workflow.
- Added CI checks for tracked environment files, high-risk credential patterns, dependency vulnerabilities, and production build.
- Confirmed no real `.env` file is tracked on the current branch.

## Important remaining owner actions

1. Supabase Security Advisor still reports **Leaked Password Protection Disabled**. Enable it in Supabase Dashboard → Authentication → Providers → Email → Password security. Supabase documents this feature as available on Pro plans and above: https://supabase.com/docs/guides/auth/password-security
2. Git history contains old commits that added and later removed `.env`. The historical service-role entry inspected was placeholder-like rather than a valid JWT, but treat any real production secret ever stored there as compromised and rotate it. The current CI scan checks tracked source; it does not erase past Git objects.
3. Rewriting Git history to remove old `.env` blobs requires a coordinated force-push and may disrupt collaborators, forks, and open branches. Do not do this without a planned repository-wide history rewrite.
4. Deployment environment variables and provider-side secrets are not readable through this repository audit. Confirm `ROHI_SESSION_SECRET`, Supabase secret/service-role key, `SITE_PASSWORD` (bootstrap only), and webhook tokens are set only in the deployment secret store. Rotate any value that may have been exposed.
5. After deployment, smoke-test admin, staff, and agent login, email delivery, agent registration, approval, and password reset. MFA is now required for these custom login flows.

## Operational note

The 16 RLS-enabled/no-policy tables are intentional server-only tables, not a recommendation to add broad authenticated policies. Their anon/authenticated table grants were verified as false. Do not create public policies for financial, credential, backup, rate-limit, or airline-ledger data.
