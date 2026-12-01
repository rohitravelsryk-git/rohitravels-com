-- Restore the login OTP table used by admin/staff/agent sign-in verification.
-- Idempotent: safe to run more than once. RLS stays enabled; only service_role can access.
CREATE TABLE IF NOT EXISTS public.login_otps (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  purpose text NOT NULL CHECK (purpose IN ('admin','staff','agent')),
  subject text NOT NULL DEFAULT '',
  email text NOT NULL,
  code_hash text NOT NULL,
  attempts integer NOT NULL DEFAULT 0,
  expires_at timestamp with time zone NOT NULL,
  used_at timestamp with time zone,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.login_otps ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.login_otps FROM anon, authenticated;
GRANT ALL ON public.login_otps TO service_role;

CREATE INDEX IF NOT EXISTS login_otps_created_idx ON public.login_otps (created_at DESC);
CREATE INDEX IF NOT EXISTS login_otps_subject_idx ON public.login_otps (purpose, subject) WHERE used_at IS NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'login_otps' AND policyname = 'service_role_all_login_otps'
  ) THEN
    CREATE POLICY "service_role_all_login_otps" ON public.login_otps
      FOR ALL TO service_role USING (true) WITH CHECK (true);
  END IF;
END $$;

-- Refresh the API schema cache so the app sees the table immediately.
NOTIFY pgrst, 'reload schema';
