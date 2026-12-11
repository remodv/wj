-- 001: هوية الأدمن
-- استبدل القيمة أدناه بمعرّف (UUID) حساب الأدمن من:
-- Supabase Dashboard > Authentication > Users
-- قبل تشغيل هذا الملف.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path to 'public'
as $$
  select auth.uid() = '00000000-0000-0000-0000-000000000000'::uuid;
$$;

create or replace function public._admin_check(pw text)
returns text
language sql
stable
security definer
set search_path to 'public'
as $$
  select case when public.is_admin() then 'ok' else 'wrong' end;
$$;

create or replace function public.check_admin(pw text)
returns text
language sql
security definer
set search_path to 'public', 'extensions'
as $$ select public._admin_check(pw) $$;
