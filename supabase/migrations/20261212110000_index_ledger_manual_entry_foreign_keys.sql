-- Cover both foreign keys on ledger_manual_entries to avoid table scans
-- during joins and ON DELETE checks against auth.users.
CREATE INDEX IF NOT EXISTS idx_ledger_manual_entries_agent_user_id
  ON public.ledger_manual_entries (agent_user_id);

CREATE INDEX IF NOT EXISTS idx_ledger_manual_entries_created_by
  ON public.ledger_manual_entries (created_by);
