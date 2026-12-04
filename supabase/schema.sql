-- Run this SQL in your Supabase project's SQL Editor

create table if not exists public.user_goal_states (
  user_id uuid primary key references auth.users(id) on delete cascade,
  state jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.user_goal_states enable row level security;

drop policy if exists "Users can read their own goal state" on public.user_goal_states;
create policy "Users can read their own goal state"
  on public.user_goal_states
  for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own goal state" on public.user_goal_states;
create policy "Users can insert their own goal state"
  on public.user_goal_states
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own goal state" on public.user_goal_states;
create policy "Users can update their own goal state"
  on public.user_goal_states
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
