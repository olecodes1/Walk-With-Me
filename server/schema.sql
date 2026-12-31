-- Walk With Me — Neon schema
-- Apply with: npm run db:setup

create extension if not exists pgcrypto;

create table if not exists profiles (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  display_name text not null default '',
  role text not null default 'user' check (role in ('user', 'admin')),
  password_hash text not null,
  created_at timestamptz not null default now()
);

create table if not exists sessions (
  token_hash text primary key,
  user_id uuid not null references profiles (id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists sessions_user_idx on sessions (user_id);

create table if not exists user_preferences (
  user_id uuid primary key references profiles (id) on delete cascade,
  theme text not null default 'system' check (theme in ('light', 'dark', 'system')),
  preferred_translation text not null default 'NIV',
  reading_site text not null default '' check (reading_site in ('', 'biblegateway', 'youversion')),
  timezone text not null default 'UTC',
  reminder_enabled boolean not null default false,
  reminder_time text not null default '07:00',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists user_reading_plans (
  user_id uuid primary key references profiles (id) on delete cascade,
  plan_id text not null default 'selah-365',
  started_on date not null,
  start_mode text not null default 'calendar' check (start_mode in ('calendar', 'fresh')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists reading_progress (
  user_id uuid not null references profiles (id) on delete cascade,
  plan_day integer not null check (plan_day between 1 and 365),
  passage_index integer not null check (passage_index >= 1),
  status text not null check (status in ('not_started', 'in_progress', 'completed')),
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, plan_day, passage_index)
);

create index if not exists reading_progress_user_day_idx on reading_progress (user_id, plan_day);

create table if not exists journal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles (id) on delete cascade,
  plan_day integer not null check (plan_day between 1 and 365),
  title text not null default '',
  body text not null default '',
  prayer text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists journal_entries_user_updated_idx on journal_entries (user_id, updated_at desc);
