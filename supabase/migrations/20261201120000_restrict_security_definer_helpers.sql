-- Restrict exposed SECURITY DEFINER helpers to the roles that need them.
-- has_role() is used by authenticated admin RLS policies; it must not be callable
-- by anonymous visitors. rls_auto_enable() is an internal event-trigger helper,
-- never an application RPC endpoint.
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM PUBLIC, anon, authenticated, service_role;
