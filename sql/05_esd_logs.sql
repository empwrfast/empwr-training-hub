-- EMPWR training hub: ESD Program (conditioning) logs, saved online
-- Safe to run more than once. Rules are ON from day one for these two tables:
--   the person signed in sees and edits only their own rides; staff see everyone's.
-- Rows are keyed by the sign-in email, so coaches (staff with no member row) can log too.

create table if not exists sgpt.esd_logs (
  id          uuid primary key,
  email       text not null default lower(coalesce(auth.jwt() ->> 'email', '')),
  member_id   text,
  machine     text not null default 'echo_bike',
  ride_date   date not null,
  session_key text,
  week        int,
  data        jsonb not null default '{}'::jsonb,
  deleted     boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists esd_logs_email_idx on sgpt.esd_logs (lower(email), ride_date desc);

create table if not exists sgpt.esd_profile (
  email      text primary key default lower(coalesce(auth.jwt() ->> 'email', '')),
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table sgpt.esd_logs enable row level security;
alter table sgpt.esd_profile enable row level security;
revoke all on sgpt.esd_logs, sgpt.esd_profile from anon;
grant select, insert, update, delete on sgpt.esd_logs, sgpt.esd_profile to authenticated;

-- Staff and gym devices: everything (same rule name as the rest of the hub)
drop policy if exists hub_staff_all on sgpt.esd_logs;
create policy hub_staff_all on sgpt.esd_logs for all to authenticated
  using (sgpt.is_staff()) with check (sgpt.is_staff());
drop policy if exists hub_staff_all on sgpt.esd_profile;
create policy hub_staff_all on sgpt.esd_profile for all to authenticated
  using (sgpt.is_staff()) with check (sgpt.is_staff());

-- Current members (active in the hub): only rows with their own email.
-- Names start with hub_ so the hub lock-down script (02) keeps them.
drop policy if exists hub_esd_own on sgpt.esd_logs;
create policy hub_esd_own on sgpt.esd_logs for all to authenticated
  using (sgpt.my_member_id() is not null and lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')))
  with check (sgpt.my_member_id() is not null and lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));
drop policy if exists hub_esd_own on sgpt.esd_profile;
create policy hub_esd_own on sgpt.esd_profile for all to authenticated
  using (sgpt.my_member_id() is not null and lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')))
  with check (sgpt.my_member_id() is not null and lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));

-- Check: both should say rules_on = true with 2 rules each
select c.relname as table_name, c.relrowsecurity as rules_on,
       (select count(*) from pg_policies p where p.schemaname = 'sgpt' and p.tablename = c.relname) as rules
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'sgpt' and c.relname in ('esd_logs', 'esd_profile') order by 1;
