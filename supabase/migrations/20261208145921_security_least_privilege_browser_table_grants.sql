-- Tighten browser-role privileges beyond RLS.
-- RLS filters rows, but TRUNCATE/MAINTAIN/REFERENCES/TRIGGER are table-level
-- privileges and should never be granted to public browser roles.
revoke truncate, maintain, references, trigger
  on all tables in schema public
  from anon, authenticated;

-- Backup internals are server-only and must never be exposed through the Data API.
revoke all privileges
  on table
    public.backup_errors,
    public.backup_runs,
    public.backup_settings,
    public.backup_snapshots,
    public.backup_tables
  from anon, authenticated;

-- PII-bearing enquiries are accepted only through the rate-limited server endpoint.
revoke all privileges on table public.queries from anon, authenticated;

-- Anonymous users have no direct booking-row operations; authenticated ownership
-- policies and narrowly scoped column grants remain the only browser access path.
revoke all privileges on table public.agent_bookings from anon;
