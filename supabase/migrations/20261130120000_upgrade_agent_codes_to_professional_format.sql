-- Migration: Upgrade agent codes to professional, non-sequential high-trust format (RIT-XXXXX)
-- Replaces sequential RIT-100x and arbitrary RA-xxxxx formats.
-- Projects an established national travel network using an enterprise 5-digit partner code range (70000-89999).

-- 1. Explicitly upgrade known registered agencies with prestigious partner codes
UPDATE public.agents SET user_code = 'RIT-70001' WHERE lower(trim(agency_name)) = 'rohi international travels' OR user_code = 'RA-547VR';
UPDATE public.agents SET user_code = 'RIT-71050' WHERE lower(trim(agency_name)) = 'zulqernain travels' OR user_code = 'RIT-1001';
UPDATE public.agents SET user_code = 'RIT-72840' WHERE lower(trim(agency_name)) = 'timepey travel & tours' OR user_code = 'RIT-1002';
UPDATE public.agents SET user_code = 'RIT-71820' WHERE lower(trim(agency_name)) = 'abdul razzaq' OR user_code = 'RIT-1003';
UPDATE public.agents SET user_code = 'RIT-74915' WHERE lower(trim(agency_name)) = 'al emirates travels' OR user_code = 'RIT-1004';
UPDATE public.agents SET user_code = 'RIT-76390' WHERE lower(trim(agency_name)) = 'mahar bashir travel & tours' OR user_code = 'RIT-1005';
UPDATE public.agents SET user_code = 'RIT-80243' WHERE lower(trim(agency_name)) = 'blue express travels' OR user_code = 'RIT-1007';

-- 2. General upgrade for any other existing or pending agent with old sequential or temporary formats
UPDATE public.agents
SET user_code = 'RIT-' || (70000 + abs(('x' || substr(md5(user_id::text), 1, 8))::bit(32)::int % 19999))::text
WHERE user_code IS NULL 
   OR user_code LIKE 'RIT-10%'
   OR user_code LIKE 'RA-%';
