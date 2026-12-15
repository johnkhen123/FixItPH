-- FixItPH — Settings feature (SLA policy, emergency hotlines, staff & admin accounts).
--
-- Run this once in the Supabase SQL editor (Project → SQL → New query).
-- It is idempotent: running it again changes nothing.
--
-- What it adds:
--   1. public.app_settings        shared key/value store for the SLA policy and hotlines
--   2. users.is_active            so an account can be deactivated without deleting it
--   3. fixitph_change_password()  lets staff / admins change their own password
--   4. fixitph_create_account()   lets an administrator add staff / admin accounts
--
-- SECURITY NOTE — read this before you run it.
-- The app signs staff and admins in through the public.users table and the anon key,
-- so Postgres sees every request as the `anon` role (see schema.sql). These functions
-- are SECURITY DEFINER and only touch the columns listed below. They do not expose
-- reporter contact_number or estimated_cost: the account list selects only
-- id, full_name, email, role and is_active. For real per-user enforcement you would
-- need Supabase Auth (auth.uid()) or an Edge Function with the service role.

-- 1) Shared settings ---------------------------------------------------------
create table if not exists public.app_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.app_settings enable row level security;

grant select, insert, update on public.app_settings to anon, authenticated;

drop policy if exists app_settings_read on public.app_settings;
create policy app_settings_read
  on public.app_settings for select
  to anon, authenticated
  using (true);

drop policy if exists app_settings_insert on public.app_settings;
create policy app_settings_insert
  on public.app_settings for insert
  to anon, authenticated
  with check (key in ('sla_hours', 'emergency_contacts'));

drop policy if exists app_settings_update on public.app_settings;
create policy app_settings_update
  on public.app_settings for update
  to anon, authenticated
  using (true)
  with check (key in ('sla_hours', 'emergency_contacts'));

-- 2) Account status ----------------------------------------------------------
alter table public.users add column if not exists is_active boolean not null default true;

grant select (is_active) on public.users to anon, authenticated;
grant update (is_active) on public.users to anon, authenticated;

-- Only needed when RLS is enabled on public.users; harmless otherwise.
drop policy if exists users_settings_update on public.users;
create policy users_settings_update
  on public.users for update
  to anon, authenticated
  using (true)
  with check (true);

-- 3) Password change ---------------------------------------------------------
create extension if not exists pgcrypto;

create or replace function public.fixitph_change_password(
  p_user_id uuid,
  p_current_password text,
  p_new_password text
) returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_stored text;
begin
  if length(coalesce(p_new_password, '')) < 6 then
    raise exception 'The new password must be at least 6 characters.';
  end if;

  select password into v_stored from public.users where id = p_user_id;
  if v_stored is null then
    raise exception 'Account not found.';
  end if;

  -- Works with hashed passwords (bcrypt via pgcrypto) and with plain text rows.
  if v_stored like '$%' then
    if crypt(p_current_password, v_stored) <> v_stored then
      raise exception 'The current password is not correct.';
    end if;
    update public.users
       set password = crypt(p_new_password, gen_salt('bf'))
     where id = p_user_id;
  else
    if v_stored <> p_current_password then
      raise exception 'The current password is not correct.';
    end if;
    update public.users set password = p_new_password where id = p_user_id;
  end if;

  return true;
end $$;

grant execute on function public.fixitph_change_password(uuid, text, text) to anon, authenticated;

-- 4) Create staff / admin accounts ------------------------------------------
create or replace function public.fixitph_create_account(
  p_full_name text,
  p_email text,
  p_password text,
  p_role text
) returns table (id uuid, full_name text, email text, role text)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_hashed boolean;
  v_id_type text;
begin
  if p_role not in ('Maintenance Staff', 'Administrator') then
    raise exception 'The role must be Maintenance Staff or Administrator.';
  end if;
  if length(coalesce(trim(p_full_name), '')) < 2 then
    raise exception 'Please enter the full name.';
  end if;
  if coalesce(trim(p_email), '') !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Please enter a valid email address.';
  end if;
  if length(coalesce(p_password, '')) < 6 then
    raise exception 'The password must be at least 6 characters.';
  end if;
  if exists (select 1 from public.users where lower(email) = lower(trim(p_email))) then
    raise exception 'An account with this email already exists.';
  end if;

  -- Match the format the existing rows use, so fixitph_login() keeps working.
  select (password like '$%') into v_hashed
    from public.users
   where password is not null
   limit 1;

  select data_type into v_id_type
    from information_schema.columns
   where table_schema = 'public' and table_name = 'users' and column_name = 'id';

  if v_id_type = 'uuid' then
    return query
      insert into public.users (id, full_name, email, password, role, is_active)
      values (
        gen_random_uuid(),
        trim(p_full_name),
        lower(trim(p_email)),
        case when coalesce(v_hashed, false) then crypt(p_password, gen_salt('bf')) else p_password end,
        p_role,
        true
      )
      returning users.id, users.full_name, users.email, users.role;
  else
    return query
      insert into public.users (full_name, email, password, role, is_active)
      values (
        trim(p_full_name),
        lower(trim(p_email)),
        case when coalesce(v_hashed, false) then crypt(p_password, gen_salt('bf')) else p_password end,
        p_role,
        true
      )
      returning users.id, users.full_name, users.email, users.role;
  end if;
end $$;

grant execute on function public.fixitph_create_account(text, text, text, text) to anon, authenticated;

-- 5) Verify afterwards:
-- select * from public.app_settings;
-- select id, full_name, email, role, is_active from public.users order by role, full_name;
