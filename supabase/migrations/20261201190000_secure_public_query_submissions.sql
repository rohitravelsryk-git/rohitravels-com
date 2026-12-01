-- Public enquiries must go through the rate-limited server function.
-- No direct anon/authenticated INSERT access to the PII-bearing queries table.
revoke insert on table public.queries from anon, authenticated;
drop policy if exists "Anyone can submit a query" on public.queries;

-- Query attachments are private and server-managed; only service_role may access them.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'query-attachments',
  'query-attachments',
  false,
  8388608,
  array['application/pdf','image/jpeg','image/png']
)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;
