-- Create the B2B booking document bucket as private.
-- Agents may upload/read/delete only within their own UID folder; admins can read/update
-- documents through the existing has_role helper and server functions use service_role.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'booking-attachments',
  'booking-attachments',
  false,
  20971520,
  array[
    'application/pdf',
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/heic',
    'image/heif'
  ]
)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists booking_attachments_owner_insert on storage.objects;
create policy booking_attachments_owner_insert
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'booking-attachments'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists booking_attachments_owner_select on storage.objects;
create policy booking_attachments_owner_select
  on storage.objects for select to authenticated
  using (
    bucket_id = 'booking-attachments'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.has_role(auth.uid(), 'admin'::public.app_role)
    )
  );

drop policy if exists booking_attachments_owner_delete on storage.objects;
create policy booking_attachments_owner_delete
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'booking-attachments'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists booking_attachments_owner_update on storage.objects;
create policy booking_attachments_owner_update
  on storage.objects for update to authenticated
  using (
    bucket_id = 'booking-attachments'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.has_role(auth.uid(), 'admin'::public.app_role)
    )
  )
  with check (
    bucket_id = 'booking-attachments'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.has_role(auth.uid(), 'admin'::public.app_role)
    )
  );
