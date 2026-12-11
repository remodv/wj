-- 002: المجلدات والملفات
-- المجلدات بمستوى واحد فقط. حذف المجلد يحذف سجلات ملفاته (CASCADE)،
-- أما الملفات نفسها في مخزن files فتحتاج حذفاً منفصلاً من الكود.

create table if not exists public.folders (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  pinned boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.files (
  id uuid primary key default gen_random_uuid(),
  folder_id uuid references public.folders(id) on delete cascade,
  name text not null,
  file_type text not null check (file_type in ('pdf', 'image', 'audio', 'video', 'zip', '7z')),
  storage_path text not null,
  size_bytes bigint,
  pinned boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.folders enable row level security;
alter table public.files enable row level security;

drop policy if exists "public read folders" on public.folders;
create policy "public read folders" on public.folders
  for select to public using (true);

drop policy if exists "admin write folders" on public.folders;
create policy "admin write folders" on public.folders
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "public read files" on public.files;
create policy "public read files" on public.files
  for select to public using (true);

drop policy if exists "admin write files" on public.files;
create policy "admin write files" on public.files
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
