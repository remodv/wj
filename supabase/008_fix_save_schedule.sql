-- إصلاح save_schedule: يُدرج صف اليوم عند غيابه بدلاً من إعادة saved دون كتابة.
-- يُشغَّل مرة واحدة على قاعدة Supabase الحية بعد النسخ الاحتياطي.

create or replace function public.save_schedule(pw text, day_idx integer, lessons text[])
returns text language plpgsql security definer
set search_path to 'public', 'extensions'
as $$
declare st text; l text[];
begin
  st := public._admin_check(pw);
  if st <> 'ok' then return st; end if;

  if day_idx is null or day_idx not between 0 and 6
     or array_length(lessons, 1) is distinct from 6 then
    return 'bad_data';
  end if;

  select array_agg(coalesce(nullif(left(btrim(x), 100), ''), 'لا يوجد') order by n)
    into l
    from unnest(lessons) with ordinality as t(x, n);

  update public.schedule
     set l1 = l[1], l2 = l[2], l3 = l[3], l4 = l[4], l5 = l[5], l6 = l[6]
   where day_index = day_idx;

  if not found then
    insert into public.schedule (day_index, day_name, l1, l2, l3, l4, l5, l6)
    values (day_idx,
            (array['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'])[day_idx + 1],
            l[1], l[2], l[3], l[4], l[5], l[6]);
  end if;

  return 'saved';
end;
$$;
