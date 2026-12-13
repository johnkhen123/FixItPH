-- FixItPH — schema change for the "Reopened" report status.
--
-- Run this once in the Supabase SQL editor (Project → SQL → New query).
-- The app already works without it: reopening a resolved report then falls back to
-- "In Progress". After running it, reopens are stored and shown as "Reopened".
--
-- Two cases are handled:
--   1. reports.status is a text column with a CHECK constraint listing the old statuses
--      -> the old constraint is dropped and replaced with one that includes 'Reopened'.
--   2. reports.status is a Postgres enum (or has no constraint at all)
--      -> the value is added to the enum when that type exists, otherwise nothing to do.
--
-- Nothing here touches report data: existing rows, photos, resolutions and work orders
-- are left exactly as they are.

-- 1) Replace any CHECK constraint on reports.status with the full status list.
do $$
declare
  con record;
begin
  for con in
    select c.conname
    from pg_constraint c
    where c.conrelid = 'public.reports'::regclass
      and c.contype = 'c'
      and pg_get_constraintdef(c.oid) ilike '%status%'
  loop
    execute format('alter table public.reports drop constraint %I', con.conname);
  end loop;
end $$;

alter table public.reports
  add constraint reports_status_check
  check (status in ('Pending', 'In Progress', 'Reopened', 'Resolved'));

-- 2) If status is an enum type instead, add the value to it.
do $$
declare
  type_name text;
begin
  select t.typname
    into type_name
  from pg_attribute a
  join pg_type t on t.oid = a.atttypid
  join pg_class c on c.oid = a.attrelid
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public'
    and c.relname = 'reports'
    and a.attname = 'status'
    and t.typtype = 'e';

  if type_name is not null then
    execute format('alter type public.%I add value if not exists %L', type_name, 'Reopened');
  end if;
end $$;

-- 3) The work order goes back to "In Progress" when a report is reopened, so no
--    work_orders status list change is needed.


-- =====================================================================
-- Privacy & RLS review — reports, resolution, work_orders,
-- report_reactions and audit_logs.
-- =====================================================================
--
-- Run this block after the Reopened migration above. It is idempotent: policies are
-- dropped and recreated with fixed names, so nothing is duplicated.
--
-- HOW FIXITPH AUTHENTICATES — read this before tightening anything:
--   Staff and admins sign in through the app itself (the public.users table plus the
--   fixitph_login() function). The browser always talks to Supabase with the public
--   anon key, so PostgREST sees every request — guest, staff or admin — as the `anon`
--   role. Postgres can therefore not distinguish "resident reacting" from "admin
--   deleting a report", and any policy that tried to would lock real staff out.
--
--   Sensitive fields are hidden in the application layer instead: services/reports.js
--   selects reporter_name / contact_number only when the signed-in app user is an
--   Administrator or Maintenance Staff member, so public cards, public lists and the
--   community detail modal never request or render them.
--
--   For database-level enforcement you would need Supabase Auth (auth.uid()) or an
--   Edge Function using the service role. Until then the policies below keep the guest
--   workflow functional while denying operations the app never needs.

-- 1) Enable RLS on every table the app touches.
alter table public.reports enable row level security;
alter table public.resolution enable row level security;
alter table public.work_orders enable row level security;
alter table public.report_reactions enable row level security;
alter table public.audit_logs enable row level security;

-- 2) Table privileges: the anon key needs exactly these verbs.
grant select, insert, update, delete on public.reports to anon, authenticated;
grant select, insert, update on public.resolution to anon, authenticated;
grant select, insert, update on public.work_orders to anon, authenticated;
grant select, insert, update on public.report_reactions to anon, authenticated;
grant delete on public.report_reactions to anon, authenticated;
grant select, insert on public.audit_logs to anon, authenticated;

-- 3) reports — guests read the community feed and submit; staff/admin act on rows.
drop policy if exists reports_public_read on public.reports;
create policy reports_public_read
  on public.reports for select
  to anon, authenticated
  using (true);

drop policy if exists reports_public_insert on public.reports;
create policy reports_public_insert
  on public.reports for insert
  to anon, authenticated
  with check (status::text in ('Pending', 'In Progress', 'Reopened', 'Resolved'));

drop policy if exists reports_staff_update on public.reports;
create policy reports_staff_update
  on public.reports for update
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists reports_staff_delete on public.reports;
create policy reports_staff_delete
  on public.reports for delete
  to anon, authenticated
  using (true);

-- 4) resolution — the After photo + notes written when staff complete a fix.
--    Reopening keeps the row, so it is never deleted from the app.
drop policy if exists resolution_public_read on public.resolution;
create policy resolution_public_read
  on public.resolution for select
  to anon, authenticated
  using (true);

drop policy if exists resolution_staff_write on public.resolution;
create policy resolution_staff_write
  on public.resolution for insert
  to anon, authenticated
  with check (
    length(coalesce(notes, '')) >= 10
    and (proof_url is null or proof_url ~* '^(https?://|data:image/)')
  );

drop policy if exists resolution_staff_update on public.resolution;
create policy resolution_staff_update
  on public.resolution for update
  to anon, authenticated
  using (true)
  with check (true);

-- No delete policy: a resolution is evidence of work done.

-- 5) work_orders — assignment by admin, status updates by staff.
drop policy if exists work_orders_public_read on public.work_orders;
create policy work_orders_public_read
  on public.work_orders for select
  to anon, authenticated
  using (true);

drop policy if exists work_orders_staff_insert on public.work_orders;
create policy work_orders_staff_insert
  on public.work_orders for insert
  to anon, authenticated
  with check (report_id is not null);

drop policy if exists work_orders_staff_update on public.work_orders;
create policy work_orders_staff_update
  on public.work_orders for update
  to anon, authenticated
  using (true)
  with check (true);

-- No delete policy: deleting a report cascades to its work order.

-- 6) report_reactions — one reaction per browser (report_id + voter_key).
drop policy if exists report_reactions_public_read on public.report_reactions;
create policy report_reactions_public_read
  on public.report_reactions for select
  to anon, authenticated
  using (true);

drop policy if exists report_reactions_public_write on public.report_reactions;
create policy report_reactions_public_write
  on public.report_reactions for insert
  to anon, authenticated
  with check (
    reaction_type in ('like', 'heart', 'wow', 'angry')
    and length(voter_key) between 8 and 100
    and report_id is not null
  );

drop policy if exists report_reactions_public_update on public.report_reactions;
create policy report_reactions_public_update
  on public.report_reactions for update
  to anon, authenticated
  using (true)
  with check (reaction_type in ('like', 'heart', 'wow', 'angry'));

drop policy if exists report_reactions_public_delete on public.report_reactions;
create policy report_reactions_public_delete
  on public.report_reactions for delete
  to anon, authenticated
  using (true);

-- 7) audit_logs — append-only. The app only inserts and reads (admin, staff, portal).
drop policy if exists audit_logs_public_read on public.audit_logs;
create policy audit_logs_public_read
  on public.audit_logs for select
  to anon, authenticated
  using (true);

drop policy if exists audit_logs_append_only on public.audit_logs;
create policy audit_logs_append_only
  on public.audit_logs for insert
  to anon, authenticated
  with check (action is not null and entity_type is not null);

-- No update/delete policy: the audit trail cannot be edited or erased from the client.

-- =====================================================================
-- Automatic cost estimation — estimated_cost and needed_materials.
-- =====================================================================
--
-- Run this once in the Supabase SQL editor. New reports store the estimate shown in the
-- "Report an issue" form (utils/estimator.js). Admin / Maintenance Staff can override both
-- fields in the report detail view after a site inspection.
--
--   estimated_cost    text: the peso range as shown, e.g. '₱1,500 – ₱3,200'
--   needed_materials  jsonb: array of material names, e.g. ["PVC pipe", "Teflon tape"]
--
-- Both are nullable and public: they are planning figures, not personal data. The app also
-- keeps working before this runs: services/reports.js falls back to queries without these
-- columns, and create/update retries without them.

alter table public.reports
  add column if not exists estimated_cost text,
  add column if not exists needed_materials jsonb;

comment on column public.reports.estimated_cost is
  'Automated estimate shown as a peso range, e.g. ₱1,500 – ₱3,200. Overridable by staff after inspection.';
comment on column public.reports.needed_materials is
  'JSON array of suggested materials, shown as chips. Overridable by staff after inspection.';

-- 8) Verify afterwards:
-- select tablename, policyname, cmd from pg_policies
--   where schemaname = 'public'
--     and tablename in ('reports','resolution','work_orders','report_reactions','audit_logs')
--   order by tablename, cmd;
