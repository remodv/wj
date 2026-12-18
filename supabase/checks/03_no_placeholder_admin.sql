-- فحص: يفشل إذا بقي معرّف المدير الصفري في تعريف is_admin().
-- شغّله بعد أي إعادة إنشاء لقاعدة البيانات، وقبل الاعتماد عليها.

do $$
declare src text;
begin
  select prosrc into src from pg_proc where proname = 'is_admin' limit 1;
  if src is null then
    raise exception 'FAIL: is_admin() is missing';
  end if;
  if position('00000000-0000-0000-0000-000000000000' in src) > 0 then
    raise exception 'FAIL: is_admin() still uses the placeholder UUID; replace it with the real admin UUID';
  end if;
  raise notice 'PASS: is_admin() has no placeholder UUID';
end $$;
