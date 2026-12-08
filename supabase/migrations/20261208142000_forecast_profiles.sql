create table if not exists public.finance_forecast_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  settings jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint finance_forecast_settings_is_object check (jsonb_typeof(settings) = 'object')
);
alter table public.finance_forecast_profiles enable row level security;
grant select,insert,update,delete on public.finance_forecast_profiles to authenticated;
do $$
begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='finance_forecast_profiles' and policyname='forecast_select_own') then
    create policy forecast_select_own on public.finance_forecast_profiles for select to authenticated using ((select auth.uid())=user_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='finance_forecast_profiles' and policyname='forecast_insert_own') then
    create policy forecast_insert_own on public.finance_forecast_profiles for insert to authenticated with check ((select auth.uid())=user_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='finance_forecast_profiles' and policyname='forecast_update_own') then
    create policy forecast_update_own on public.finance_forecast_profiles for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
  end if;
end $$;
