-- Individual progress and plan adjustments for the Namur half-marathon.
-- Kept separate from existing sport_workouts to avoid altering strength-workout data.
create table if not exists public.sport_running_sessions (
  user_id uuid not null references auth.users(id) on delete cascade,
  session_key text not null
    check (session_key ~ '^w([1-9]|1[0-6])-(intervals|easy|long)$'),
  status text not null default 'planned'
    check (status in ('planned', 'completed', 'skipped')),
  override_date date,
  override_title text check (char_length(override_title) <= 140),
  override_details text check (char_length(override_details) <= 3000),
  override_pace text check (char_length(override_pace) <= 80),
  override_distance_km numeric(6,2)
    check (override_distance_km > 0 and override_distance_km <= 100),
  actual_distance_km numeric(6,2)
    check (actual_distance_km >= 0 and actual_distance_km <= 100),
  actual_pace text check (char_length(actual_pace) <= 80),
  rpe smallint check (rpe between 1 and 10),
  notes text check (char_length(notes) <= 3000),
  updated_at timestamptz not null default now(),
  primary key (user_id, session_key)
);

alter table public.sport_running_sessions enable row level security;
grant select, insert, update, delete on public.sport_running_sessions to authenticated;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='sport_running_sessions' and policyname='running_select_own') then
    create policy "running_select_own" on public.sport_running_sessions
      for select to authenticated using ((select auth.uid()) = user_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='sport_running_sessions' and policyname='running_insert_own') then
    create policy "running_insert_own" on public.sport_running_sessions
      for insert to authenticated with check ((select auth.uid()) = user_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='sport_running_sessions' and policyname='running_update_own') then
    create policy "running_update_own" on public.sport_running_sessions
      for update to authenticated using ((select auth.uid()) = user_id)
      with check ((select auth.uid()) = user_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='sport_running_sessions' and policyname='running_delete_own') then
    create policy "running_delete_own" on public.sport_running_sessions
      for delete to authenticated using ((select auth.uid()) = user_id);
  end if;
end $$;
