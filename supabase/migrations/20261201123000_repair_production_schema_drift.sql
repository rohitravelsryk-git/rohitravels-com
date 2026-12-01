-- Repair production schema drift found in Supabase logs on 2026-12-01.
-- All operations are idempotent and preserve existing business records.

-- GoTrue scans these Auth token fields as strings; historical NULL values
-- caused /auth/v1/token and /auth/v1/admin/users to return HTTP 500.
UPDATE auth.users
SET recovery_token = COALESCE(recovery_token, ''),
    email_change_token_new = COALESCE(email_change_token_new, '')
WHERE recovery_token IS NULL OR email_change_token_new IS NULL;

-- Application reads these fields from inquiry_services.
ALTER TABLE public.inquiry_services
  ADD COLUMN IF NOT EXISTS photo_url text,
  ADD COLUMN IF NOT EXISTS description text;

-- These links are already used by the booking/ticket synchronization code.
ALTER TABLE public.group_tickets
  ADD COLUMN IF NOT EXISTS booking_id uuid,
  ADD COLUMN IF NOT EXISTS fare_id uuid REFERENCES public.fares(id) ON DELETE SET NULL;

CREATE UNIQUE INDEX IF NOT EXISTS group_tickets_booking_id_key
  ON public.group_tickets (booking_id) WHERE booking_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS group_tickets_fare_id_idx
  ON public.group_tickets (fare_id);

NOTIFY pgrst, 'reload schema';
