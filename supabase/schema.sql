-- =====================================================================
-- Sudoku app: Supabase schema
-- Run this once in: Supabase Dashboard -> SQL Editor -> New query -> Run
-- Safe to re-run (uses IF NOT EXISTS / DROP POLICY IF EXISTS).
-- =====================================================================

-- One row of lifetime stats per player ---------------------------------
create table if not exists public.user_stats (
  user_id                 uuid primary key references auth.users (id) on delete cascade,
  games_played            integer not null default 0,
  puzzles_completed       integer not null default 0,
  daily_puzzles_completed integer not null default 0,
  best_time_seconds       integer,
  total_time_seconds      bigint  not null default 0,
  total_mistakes          integer not null default 0,
  current_streak          integer not null default 0,
  last_completed_date     date,
  updated_at              timestamptz not null default now()
);

-- One in-progress game per mode per player -----------------------------
create table if not exists public.saved_games (
  user_id      uuid not null references auth.users (id) on delete cascade,
  mode         text not null check (mode in ('Classic', 'Zen', 'Time Attack', 'Daily Challenge')),
  state        jsonb not null,
  last_move_at bigint not null default 0,   -- ms since epoch, from the app
  updated_at   timestamptz not null default now(),
  primary key (user_id, mode)
);

-- Days on which the player finished the Daily Challenge ----------------
create table if not exists public.completed_dailies (
  user_id uuid not null references auth.users (id) on delete cascade,
  day     date not null,
  primary key (user_id, day)
);

-- Row Level Security: every player can only touch their own rows -------
alter table public.user_stats        enable row level security;
alter table public.saved_games       enable row level security;
alter table public.completed_dailies enable row level security;

drop policy if exists "own stats"   on public.user_stats;
drop policy if exists "own games"   on public.saved_games;
drop policy if exists "own dailies" on public.completed_dailies;

create policy "own stats"   on public.user_stats
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "own games"   on public.saved_games
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "own dailies" on public.completed_dailies
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
