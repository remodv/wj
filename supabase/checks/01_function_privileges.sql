-- READ-ONLY CHECK. Safe to run on the live project at any time.
-- Lists who may execute each public function (RPC endpoint).
-- Run this BEFORE and AFTER 007_hardening.sql and save the output.
select
  routine_name,
  grantee,
  privilege_type
from information_schema.routine_privileges
where routine_schema = 'public'
order by routine_name, grantee;
