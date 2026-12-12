-- Restrict public access to explicitly public website settings.
-- Admin-only settings (for example admin_menu_layout and calculators_page)
-- remain available to server-side service-role functions only.
DROP POLICY IF EXISTS "Public read site_settings" ON public.site_settings;
DROP POLICY IF EXISTS "Public can read site settings" ON public.site_settings;
DROP POLICY IF EXISTS "Public read approved site settings" ON public.site_settings;

CREATE POLICY "Public read approved site settings"
ON public.site_settings
FOR SELECT
TO anon, authenticated
USING (
  key = ANY (ARRAY[
    'psf',
    'registration_hidden',
    'agent_registration_visible',
    'announcement_banner',
    'latest_update_toast',
    'announcement_history',
    'banner_settings'
  ]::text[])
);

NOTIFY pgrst, 'reload schema';
