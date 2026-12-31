-- Walk With Me — chosen Bible website for "Read online" links
-- Run this after 002_rls_policies.sql.
-- '' means the reader has not chosen a site yet, so the app asks once.

alter table public.user_preferences
  add column if not exists reading_site text not null default ''
  check (reading_site in ('', 'biblegateway', 'youversion'));
