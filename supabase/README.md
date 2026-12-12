# Supabase Setup

This folder holds the database setup for Wajibat Bacher. I (Reda Mohammed) run the project. Claude wrote these files.

**Important:** the live project is already set up. Do not run the numbered files again on it. Only run the new hardening steps described below, after testing.

## Files

| File | Purpose | When to run |
| --- | --- | --- |
| `001_auth_admin.sql` | Admin check functions (`is_admin`, `_admin_check`, `check_admin`) | Fresh project only |
| `002_files_and_folders.sql` | `folders` and `files` tables and policies | Fresh project only |
| `003_storage_files.sql` | `files` storage bucket and its policies | Fresh project only |
| `004_schedule_subjects_roles_supervisors.sql` | Schedule, subjects, roles, supervisors | Fresh project only |
| `005_appointments.sql` | Appointments table | Fresh project only |
| `006_admin_functions.sql` | Admin save and delete functions | Fresh project only |
| `007_hardening.sql` | Least-privilege `EXECUTE` grants for admin functions | Once, after the steps in "Hardening" |
| `checks/01_function_privileges.sql` | Lists who may run each function (read-only) | Any time |
| `checks/02_hardening_test_staging.sql` | Verifies the hardening on a staging project (rolls back) | Staging only |

## Fresh project setup

1. Create a Supabase project.
2. In **Authentication > Providers**, turn off public sign-ups.
3. In **Authentication > Users**, create the admin account and copy its user ID (UUID).
4. In `001_auth_admin.sql`, replace the placeholder `00000000-0000-0000-0000-000000000000` with that UUID. The same UUID must be set in `public/assets/js/config.js` as `ADMIN_UID`.
5. Run `001` to `006` in the SQL editor, one file at a time, in order.
6. Insert seven rows into `schedule`, with `day_index` from 0 to 6 and a matching `day_name`. Lessons start as `لا يوجد` (none).
7. Confirm that RLS is enabled on every table and that writes from a non-admin account are refused.

## Hardening (migration 007)

The admin functions currently inherit the default `EXECUTE` grant to `PUBLIC`. Migration `007` removes it from `PUBLIC` and `anon`, and grants it to `authenticated` only. It does not drop data, tables, or policies.

Follow these steps exactly:

1. **Backup.** In the Supabase dashboard, take a backup of the project.
2. **Record the current state.** Run `checks/01_function_privileges.sql` and save the output.
3. **Test on staging.** Create a staging project from the same SQL, then run `007_hardening.sql` and `checks/02_hardening_test_staging.sql` there. Replace `<STAGING-ADMIN-UUID>` in the test file with the staging admin UUID first. Every line must print `PASS`.
4. **Deploy the matching frontend** to a test branch and check the admin page: login, schedule save, appointment save and delete, and file upload.
5. **Apply on production.** Run `007_hardening.sql` in the SQL editor.
6. **Verify.** Run `checks/01_function_privileges.sql` again and compare with the saved output. Then log in as admin and save one appointment. Finally, check that a logged-out visitor still sees the public pages.

If anything fails in step 4 or 6, restore the backup and report the problem before trying again.

## Notes

- The `id` columns of `subjects`, `roles`, `supervisors`, and `appointments` are generated automatically. The add functions do not pass an ID.
- Deleting a folder deletes its file records but **not** the stored objects. Delete the objects from the bucket first.
- Never put a `service_role` key or the database password in the repository or in browser files.
- The `anon` key in `config.js` is public by design. Row Level Security is what protects the data.
