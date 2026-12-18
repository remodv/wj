-- 006: دوال الحفظ والحذف (كلها تتحقق من الأدمن أولاً)

-- المواعيد
create or replace function public.admin_save_appointment(pw text, p_id integer, p_title text, p_date date)
returns text language plpgsql security definer
set search_path to 'public', 'extensions'
as $$
declare
  st text;
  t  text := left(btrim(coalesce(p_title, '')), 80);
begin
  st := public._admin_check(pw);
  if st <> 'ok' then return st; end if;
  if t = '' or p_date is null then return 'bad_data'; end if;

  if p_id is null then
    insert into public.appointments (title, appt_date) values (t, p_date);
  else
    update public.appointments set title = t, appt_date = p_date where id = p_id;
    if not found then return 'bad_data'; end if;
  end if;
  return 'saved';
end;
$$;

create or replace function public.admin_delete_appointment(pw text, p_id integer)
returns text language plpgsql security definer
set search_path to 'public', 'extensions'
as $$
declare st text;
begin
  st := public._admin_check(pw);
  if st <> 'ok' then return st; end if;
  delete from public.appointments where id = p_id;
  return 'deleted';
end;
$$;

-- الأدوار
create or replace function public.admin_save_role(pw text, p_id integer, p_name text)
returns text language plpgsql security definer
set search_path to 'public', 'extensions'
as $$
declare
  st text;
  n  text := left(btrim(coalesce(p_name, '')), 60);
begin
  st := public._admin_check(pw);
  if st <> 'ok' then return st; end if;
  if n = '' then return 'bad_data'; end if;

  begin
    if p_id is null then
      insert into public.roles (name) values (n);
    else
      update public.roles set name = n where id = p_id;
      if not found then return 'bad_data'; end if;
    end if;
    return 'saved';
  exception
    when unique_violation then return 'duplicate';
  end;
end;
$$;

create or replace function public.admin_delete_role(pw text, p_id integer)
returns text language plpgsql security definer
set search_path to 'public', 'extensions'
as $$
declare st text;
begin
  st := public._admin_check(pw);
  if st <> 'ok' then return st; end if;
  delete from public.roles where id = p_id; -- الناشرون المرتبطون يصبح منصبهم فارغاً
  return 'deleted';
end;
$$;

-- المواد
create or replace function public.admin_save_subject(pw text, p_id integer, p_name text)
returns text language plpgsql security definer
set search_path to 'public', 'extensions'
as $$
declare
  st text;
  n  text := left(btrim(coalesce(p_name, '')), 60);
begin
  st := public._admin_check(pw);
  if st <> 'ok' then return st; end if;
  if n = '' then return 'bad_data'; end if;

  begin
    if p_id is null then
      insert into public.subjects (name) values (n);
    else
      update public.subjects set name = n where id = p_id;
      if not found then return 'bad_data'; end if;
    end if;
    return 'saved';
  exception
    when unique_violation then return 'duplicate';
  end;
end;
$$;

create or replace function public.admin_delete_subject(pw text, p_id integer)
returns text language plpgsql security definer
set search_path to 'public', 'extensions'
as $$
declare st text;
begin
  st := public._admin_check(pw);
  if st <> 'ok' then return st; end if;
  delete from public.subjects where id = p_id;
  return 'deleted';
end;
$$;

-- المشرفون
create or replace function public.admin_save_supervisor(pw text, p_id integer, p_name text, p_username text, p_role_id integer)
returns text language plpgsql security definer
set search_path to 'public', 'extensions'
as $$
declare
  st text;
  n  text := left(btrim(coalesce(p_name, '')), 60);
  u  text := left(btrim(coalesce(p_username, '')), 40);
begin
  st := public._admin_check(pw);
  if st <> 'ok' then return st; end if;
  if n = '' then return 'bad_data'; end if;
  if u <> '' and left(u, 1) <> '@' then u := '@' || u; end if;

  begin
    if p_id is null then
      insert into public.supervisors (name, username, role_id) values (n, u, p_role_id);
    else
      update public.supervisors set name = n, username = u, role_id = p_role_id where id = p_id;
      if not found then return 'bad_data'; end if;
    end if;
    return 'saved';
  exception
    when unique_violation then return 'duplicate';
    when foreign_key_violation then return 'bad_data';
  end;
end;
$$;

create or replace function public.admin_delete_supervisor(pw text, p_id integer)
returns text language plpgsql security definer
set search_path to 'public', 'extensions'
as $$
declare st text;
begin
  st := public._admin_check(pw);
  if st <> 'ok' then return st; end if;
  delete from public.supervisors where id = p_id;
  return 'deleted';
end;
$$;

-- الجدول الأسبوعي (6 حصص لكل يوم، day_idx من 0 إلى 6)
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
