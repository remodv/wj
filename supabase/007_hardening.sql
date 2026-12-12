-- 007: least-privilege EXECUTE grants for the admin RPC functions.
--
-- STATUS: NOT APPLIED. Do not run until all of the following are true:
--   1. A full project backup has been taken from the Supabase dashboard.
--   2. supabase/checks/01_function_privileges.sql has been run and saved.
--   3. The new frontend has been tested on a staging branch.
--
-- What it does: removes EXECUTE from PUBLIC and the anon role for every
-- admin RPC function, then grants it explicitly to authenticated users.
-- Admin checks inside the functions still apply (non-admins receive 'wrong').
--
-- It does NOT drop or modify tables, data, policies, or is_admin().
-- is_admin() stays executable by everyone because RLS policies call it.
--
-- The whole file runs in one transaction: if any signature below does not
-- match the live database, nothing is changed.

begin;

-- Appointments
revoke execute on function public.admin_save_appointment(text, integer, text, date) from public, anon;
grant  execute on function public.admin_save_appointment(text, integer, text, date) to authenticated;
revoke execute on function public.admin_delete_appointment(text, integer) from public, anon;
grant  execute on function public.admin_delete_appointment(text, integer) to authenticated;

-- Roles
revoke execute on function public.admin_save_role(text, integer, text) from public, anon;
grant  execute on function public.admin_save_role(text, integer, text) to authenticated;
revoke execute on function public.admin_delete_role(text, integer) from public, anon;
grant  execute on function public.admin_delete_role(text, integer) to authenticated;

-- Subjects
revoke execute on function public.admin_save_subject(text, integer, text) from public, anon;
grant  execute on function public.admin_save_subject(text, integer, text) to authenticated;
revoke execute on function public.admin_delete_subject(text, integer) from public, anon;
grant  execute on function public.admin_delete_subject(text, integer) to authenticated;

-- Supervisors
revoke execute on function public.admin_save_supervisor(text, integer, text, text, integer) from public, anon;
grant  execute on function public.admin_save_supervisor(text, integer, text, text, integer) to authenticated;
revoke execute on function public.admin_delete_supervisor(text, integer) from public, anon;
grant  execute on function public.admin_delete_supervisor(text, integer) to authenticated;

-- Schedule
revoke execute on function public.save_schedule(text, integer, text[]) from public, anon;
grant  execute on function public.save_schedule(text, integer, text[]) to authenticated;

-- Password check helpers (internal; called from the functions above)
revoke execute on function public.check_admin(text) from public, anon;
grant  execute on function public.check_admin(text) to authenticated;
revoke execute on function public._admin_check(text) from public, anon;
grant  execute on function public._admin_check(text) to authenticated;

commit;

-- After running, execute supabase/checks/01_function_privileges.sql again
-- and compare the output with the saved "before" result.
