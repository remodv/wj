-- STAGING ONLY. Run on a test/staging Supabase project, never on production.
-- Everything runs inside one transaction that is rolled back at the end,
-- so no test data is kept.
--
-- Replace the UUID below with the admin account of the STAGING project.

begin;

set local role anon;
do $$ begin
  perform public.admin_save_appointment('', null, 'anon test', current_date);
  raise exception 'FAIL: anon could execute admin_save_appointment';
exception when insufficient_privilege then
  raise notice 'PASS: anon is denied the admin mutator';
end $$;
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub', '<STAGING-ADMIN-UUID>', true);
select set_config('request.jwt.claims', json_build_object('sub', '<STAGING-ADMIN-UUID>', 'role', 'authenticated')::text, true);
do $$ declare r text; begin
  r := public.admin_save_appointment('', null, 'admin test', current_date);
  if r <> 'saved' then raise exception 'FAIL: admin save returned %', r; end if;
  raise notice 'PASS: admin can save';
end $$;
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);
select set_config('request.jwt.claims', json_build_object('sub', '11111111-1111-1111-1111-111111111111', 'role', 'authenticated')::text, true);
do $$ declare r text; begin
  r := public.admin_save_appointment('', null, 'intruder', current_date);
  if r <> 'wrong' then raise exception 'FAIL: non-admin got %', r; end if;
  raise notice 'PASS: non-admin is refused by the function';
end $$;
reset role;

rollback;
