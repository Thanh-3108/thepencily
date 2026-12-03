-- =============================================================================
-- The Pencily Digital SAT Studio — Supabase Schema Migration
-- Run this SQL in Supabase Dashboard -> SQL Editor
-- =============================================================================

-- 1. Public / Community SAT Question Bank
create table if not exists public.sat_questions (
  id text primary key,
  external_id text,
  section text not null,
  domain text not null,
  difficulty text not null,
  source text default 'imported',
  payload jsonb not null,
  fix_count integer not null default 0,
  last_fix_meta jsonb,
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.sat_questions enable row level security;

create policy "Anyone can read SAT questions"
  on public.sat_questions for select
  using (true);

create policy "Admins can insert/update/delete SAT questions"
  on public.sat_questions for all
  using (public.is_academic())
  with check (public.is_academic());

-- 2. User SAT Practice Sessions
create table if not exists public.sat_sessions (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  payload jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_sat_sessions_user_id on public.sat_sessions(user_id);
alter table public.sat_sessions enable row level security;

create policy "Users manage their own SAT sessions"
  on public.sat_sessions for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 3. User SAT Question Attempts
create table if not exists public.sat_attempts (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  session_id text not null,
  question_id text not null,
  payload jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_sat_attempts_user_id on public.sat_attempts(user_id);
alter table public.sat_attempts enable row level security;

create policy "Users manage their own SAT attempts"
  on public.sat_attempts for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 4. User SAT Preferences (Target Score & Theme)
create table if not exists public.sat_user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  target_score integer not null default 1450,
  exam_theme text not null default 'bluebook',
  updated_at timestamptz not null default now()
);

alter table public.sat_user_preferences enable row level security;

create policy "Users manage their own SAT preferences"
  on public.sat_user_preferences for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
