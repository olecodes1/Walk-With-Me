-- Selah — initial schema
-- Run this in the Supabase SQL editor, or apply it with the Supabase CLI.
--
-- The reading plan itself lives in the app (src/data/readingPlan.js).
-- The database stores each reader's private data and their role.

create extension if not exists pgcrypto;

-- Profiles: one row per auth user. role controls access to the admin dashboard.
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null default '',
  display_name text not null default '',
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now()
);

-- Create a profile automatically when a user signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, display_name)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'name', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Reader preferences: appearance, translation and reminder settings.
create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users (id) on delete cascade,
  theme text not null default 'system' check (theme in ('light', 'dark', 'system')),
  preferred_translation text not null default 'NIV',
  timezone text not null default 'UTC',
  reminder_enabled boolean not null default false,
  reminder_time text not null default '07:00',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- One active plan per reader: start date plus start mode.
--   calendar = continue from the reading for the start date (e.g. 5 May content)
--   fresh    = start with 1 January content, then run 365 days from the start date
create table if not exists public.user_reading_plans (
  user_id uuid primary key references auth.users (id) on delete cascade,
  plan_id text not null default 'selah-365',
  started_on date not null,
  start_mode text not null default 'calendar' check (start_mode in ('calendar', 'fresh')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Passage-level completion. plan_day is the plan day (1 = 1 January reading,
-- 365 = 31 December reading); passage_index is the order within that day.
create table if not exists public.reading_progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  plan_day integer not null check (plan_day between 1 and 365),
  passage_index integer not null check (passage_index >= 1),
  status text not null check (status in ('not_started', 'in_progress', 'completed')),
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, plan_day, passage_index)
);

create index if not exists reading_progress_user_day_idx
  on public.reading_progress (user_id, plan_day);

-- Private reflections and prayers for a reading day.
create table if not exists public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  plan_day integer not null check (plan_day between 1 and 365),
  title text not null default '',
  body text not null default '',
  prayer text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists journal_entries_user_updated_idx
  on public.journal_entries (user_id, updated_at desc);
