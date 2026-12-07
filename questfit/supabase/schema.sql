-- QuestFit database schema for Supabase
-- Run once in Supabase Dashboard > SQL Editor > New query > paste > Run

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  sex text check (sex in ('male','female','other')),
  birth_year int check (birth_year between 1940 and 2010),
  height_cm numeric check (height_cm between 100 and 230),
  baseline_weight_kg numeric check (baseline_weight_kg between 25 and 250),
  baseline_met_min numeric,            -- c0 from IPAQ-SF
  study_start date,                    -- Monday of week 1
  consent boolean not null default false,
  points int not null default 0,
  onboarded boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.activity_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  activity_type text not null,         -- walk, squat, jumping_jack, stairs, cardio, stretch, run, cycle
  started_at timestamptz not null,
  ended_at timestamptz not null,
  duration_min numeric not null check (duration_min >= 0 and duration_min <= 300),
  reps int,
  floors int,
  met numeric not null,
  met_min numeric not null,            -- met * duration_min
  completion text not null check (completion in ('done','almost','nope')),
  rpe int not null check (rpe between 0 and 10),
  note text,
  created_at timestamptz not null default now()
);
create index if not exists activity_sessions_user_time on public.activity_sessions(user_id, started_at);

create table if not exists public.daily_checkins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  steps int check (steps between 0 and 100000),
  bed_time time,
  wake_time time,
  sleep_minutes int check (sleep_minutes between 0 and 1440),
  sleep_quality int check (sleep_quality between 1 and 5),
  mood int check (mood between 1 and 5),
  stress int check (stress between 1 and 5),
  soreness int check (soreness between 1 and 5),
  no_exercise_reason text,             -- busy, tired, sick, weather, other
  created_at timestamptz not null default now(),
  unique (user_id, date)
);

create table if not exists public.weekly_weights (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  week_start date not null,
  weight_kg numeric not null check (weight_kg between 25 and 250),
  waist_cm numeric check (waist_cm between 40 and 200),
  created_at timestamptz not null default now(),
  unique (user_id, week_start)
);

create table if not exists public.quests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  week_start date not null,
  week_index int not null,
  duration_min int not null,
  frequency int not null,
  intensity_met numeric not null default 3.3,
  target_met_min numeric not null,
  c0 numeric not null,
  span numeric not null,               -- s
  offset_weeks numeric not null,       -- o
  risk_score numeric,                  -- ML risk of not reaching goal (0-1)
  rule_applied text,                   -- initial, R1_regress, R2_progress, R3_shift, keep
  created_at timestamptz not null default now(),
  unique (user_id, week_start)
);

create table if not exists public.questionnaires (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('psqi','sus','ipaq')),
  phase text not null check (phase in ('pre','post')),
  answers jsonb not null,
  score numeric,
  created_at timestamptz not null default now()
);

create table if not exists public.badges (
  user_id uuid not null references auth.users(id) on delete cascade,
  code text not null,
  earned_at timestamptz not null default now(),
  primary key (user_id, code)
);

-- ===== Row Level Security: each user sees and writes only their own rows =====
alter table public.profiles enable row level security;
alter table public.activity_sessions enable row level security;
alter table public.daily_checkins enable row level security;
alter table public.weekly_weights enable row level security;
alter table public.quests enable row level security;
alter table public.questionnaires enable row level security;
alter table public.badges enable row level security;

drop policy if exists own_profile on public.profiles;
create policy own_profile on public.profiles for all using (auth.uid() = id) with check (auth.uid() = id);

do $$
declare t text;
begin
  foreach t in array array['activity_sessions','daily_checkins','weekly_weights','questionnaires','badges'] loop
    execute format('drop policy if exists own_rows on public.%I', t);
    execute format('create policy own_rows on public.%I for all using (auth.uid() = user_id) with check (auth.uid() = user_id)', t);
  end loop;
end $$;

-- Quests: users may only READ their quests. New weekly quests are written by the
-- weekly script (service role key, bypasses RLS) or by create_initial_quest() below.
drop policy if exists read_own_quests on public.quests;
create policy read_own_quests on public.quests for select using (auth.uid() = user_id);

-- First quest at onboarding (only if the user has no quest yet; values are bounded)
create or replace function public.create_initial_quest(
  p_week_start date, p_week_index int, p_c0 numeric, p_duration int, p_frequency int, p_span numeric, p_offset numeric
) returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if exists (select 1 from quests where user_id = auth.uid()) then return; end if;
  if p_duration not between 5 and 30 or p_frequency not between 3 and 5 then raise exception 'invalid quest'; end if;
  insert into quests (user_id, week_start, week_index, duration_min, frequency, intensity_met, target_met_min, c0, span, offset_weeks, rule_applied)
  values (auth.uid(), p_week_start, p_week_index, p_duration, p_frequency, 3.3, round(3.3 * p_duration * p_frequency), p_c0, p_span, p_offset, 'initial');
end $$;
grant execute on function public.create_initial_quest to authenticated;
