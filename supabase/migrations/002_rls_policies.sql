-- Selah — row level security and admin helper
-- Run this after 001_initial_schema.sql.
--
-- To make your first administrator, sign up in the app, then run this once in
-- the Supabase SQL editor:
--
--   update public.profiles set role = 'admin' where email = 'you@example.com';

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- Only an admin may change a role, and never their own admin role.
create or replace function public.admin_set_user_role(target_user uuid, new_role text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can change roles.';
  end if;
  if new_role not in ('user', 'admin') then
    raise exception 'Role must be user or admin.';
  end if;
  if target_user = auth.uid() and new_role = 'user' then
    raise exception 'You cannot remove your own admin role.';
  end if;
  update public.profiles set role = new_role where id = target_user;
  if not found then
    raise exception 'User not found.';
  end if;
end;
$$;

revoke all on function public.admin_set_user_role(uuid, text) from public;
grant execute on function public.admin_set_user_role(uuid, text) to authenticated;

revoke all on function public.handle_new_user() from public, anon, authenticated;

-- ---------------------------- table privileges ----------------------------

revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
-- profile creation uses only these three columns; role keeps its safe default
grant insert (id, email, display_name) on public.profiles to authenticated;
-- readers may only edit their own display name; role changes go through the RPC above
grant update (display_name) on public.profiles to authenticated;

revoke all on public.user_preferences from anon, authenticated;
grant select, insert, update, delete on public.user_preferences to authenticated;

revoke all on public.user_reading_plans from anon, authenticated;
grant select, insert, update, delete on public.user_reading_plans to authenticated;

revoke all on public.reading_progress from anon, authenticated;
grant select, insert, update, delete on public.reading_progress to authenticated;

revoke all on public.journal_entries from anon, authenticated;
grant select, insert, update, delete on public.journal_entries to authenticated;

-- ---------------------------- enable RLS ----------------------------

alter table public.profiles enable row level security;
alter table public.user_preferences enable row level security;
alter table public.user_reading_plans enable row level security;
alter table public.reading_progress enable row level security;
alter table public.journal_entries enable row level security;

-- ---------------------------- profiles ----------------------------

drop policy if exists "Profiles are visible to their owner and admins" on public.profiles;
create policy "Profiles are visible to their owner and admins"
  on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());

drop policy if exists "Users can create their own profile" on public.profiles;
create policy "Users can create their own profile"
  on public.profiles for insert to authenticated
  with check (id = auth.uid());

drop policy if exists "Users update their own profile and admins update any" on public.profiles;
create policy "Users update their own profile and admins update any"
  on public.profiles for update to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

-- ---------------------------- user_preferences ----------------------------

drop policy if exists "Users manage their own preferences" on public.user_preferences;
create policy "Users manage their own preferences"
  on public.user_preferences for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Admins can read all preferences" on public.user_preferences;
create policy "Admins can read all preferences"
  on public.user_preferences for select to authenticated
  using (public.is_admin());

-- ---------------------------- user_reading_plans ----------------------------

drop policy if exists "Users manage their own reading plan" on public.user_reading_plans;
create policy "Users manage their own reading plan"
  on public.user_reading_plans for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Admins can read all reading plans" on public.user_reading_plans;
create policy "Admins can read all reading plans"
  on public.user_reading_plans for select to authenticated
  using (public.is_admin());

-- ---------------------------- reading_progress ----------------------------

drop policy if exists "Users manage their own reading progress" on public.reading_progress;
create policy "Users manage their own reading progress"
  on public.reading_progress for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Admins can read all reading progress" on public.reading_progress;
create policy "Admins can read all reading progress"
  on public.reading_progress for select to authenticated
  using (public.is_admin());

-- ---------------------------- journal_entries ----------------------------

drop policy if exists "Users manage their own journal entries" on public.journal_entries;
create policy "Users manage their own journal entries"
  on public.journal_entries for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Admins can read all journal entries" on public.journal_entries;
create policy "Admins can read all journal entries"
  on public.journal_entries for select to authenticated
  using (public.is_admin());
