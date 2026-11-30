-- Restore the original table privilege so signed-in users can read THEIR OWN
-- role rows (needed by the agent portal admin check). Row Level Security stays
-- enabled; the existing "roles self read" policy still limits visibility to
-- auth.uid() = user_id (or admins). No INSERT/UPDATE/DELETE is granted.
GRANT SELECT ON public.user_roles TO authenticated;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
