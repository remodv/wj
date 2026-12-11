-- 003: مخزن الملفات (bucket: files)
-- عام للقراءة، الحد 40 ميغابايت، والأنواع المسموحة محددة.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'files', 'files', true, 41943040,
  array['application/pdf', 'image/*', 'audio/*', 'video/*',
        'application/zip', 'application/x-7z-compressed']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "public read files bucket" on storage.objects;
create policy "public read files bucket" on storage.objects
  for select to public using (bucket_id = 'files');

drop policy if exists "admin write files bucket" on storage.objects;
create policy "admin write files bucket" on storage.objects
  for all to authenticated
  using (bucket_id = 'files' and public.is_admin())
  with check (bucket_id = 'files' and public.is_admin());
