-- ============================================================================
-- SportsWatching — Personal Fitness & Body Tracker
-- Initial Supabase PostgreSQL Schema + Indexes + Row Level Security (RLS)
--
-- Philosophy: Zero Friction — all measurement columns are nullable so every
-- field across all sports and body composition logs is optional.
-- ============================================================================

-- Enable trigram extension for optional server-side fuzzy search on exercises
create extension if not exists pg_trgm;

-- ----------------------------------------------------------------------------
-- 1. Core Workouts Table (gym | walking | running | swimming)
-- ----------------------------------------------------------------------------
create table if not exists public.workouts (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references auth.users(id) on delete cascade,
  sport             text not null check (sport in ('gym', 'walking', 'running', 'swimming')),
  performed_at      timestamptz not null default now(),
  name              text,
  duration_seconds  int check (duration_seconds is null or duration_seconds >= 0),
  description       text,

  -- Cardio / sport-specific optional metrics (metric units throughout)
  distance_meters   numeric check (distance_meters is null or distance_meters >= 0),
  calories          int check (calories is null or calories >= 0),
  avg_heart_rate    int check (avg_heart_rate is null or avg_heart_rate > 0),
  avg_speed_kmh     numeric check (avg_speed_kmh is null or avg_speed_kmh >= 0),
  avg_pace_sec_100m int check (avg_pace_sec_100m is null or avg_pace_sec_100m > 0),
  avg_swolf         numeric check (avg_swolf is null or avg_swolf > 0),

  created_at        timestamptz not null default now()
);

create index if not exists idx_workouts_user_performed
  on public.workouts (user_id, performed_at desc);

create index if not exists idx_workouts_user_sport_performed
  on public.workouts (user_id, sport, performed_at desc);

-- ----------------------------------------------------------------------------
-- 2. Gym Exercises Inside a Gym Workout
-- ----------------------------------------------------------------------------
create table if not exists public.gym_exercises (
  id                uuid primary key default gen_random_uuid(),
  workout_id        uuid not null references public.workouts(id) on delete cascade,
  name              text not null,
  normalized_name   text not null,
  order_index       int not null,
  superset_group_id uuid,
  notes             text
);

create index if not exists idx_gym_exercises_workout_order
  on public.gym_exercises (workout_id, order_index);

create index if not exists idx_gym_exercises_normalized_name
  on public.gym_exercises (normalized_name);

create index if not exists idx_gym_exercises_normalized_trgm
  on public.gym_exercises using gin (normalized_name gin_trgm_ops);

-- ----------------------------------------------------------------------------
-- 3. Individual Sets Inside a Gym Exercise
-- ----------------------------------------------------------------------------
create table if not exists public.gym_sets (
  id                uuid primary key default gen_random_uuid(),
  exercise_id       uuid not null references public.gym_exercises(id) on delete cascade,
  set_number        int not null,
  reps              int check (reps is null or reps >= 0),
  weight_kg         numeric check (weight_kg is null or weight_kg >= 0),
  completed         boolean not null default true
);

create index if not exists idx_gym_sets_exercise_number
  on public.gym_sets (exercise_id, set_number);

-- ----------------------------------------------------------------------------
-- 4. Body Composition Logs (Smartwatch Readings)
-- ----------------------------------------------------------------------------
create table if not exists public.body_metrics (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references auth.users(id) on delete cascade,
  recorded_at       timestamptz not null default now(),
  weight_kg         numeric check (weight_kg is null or weight_kg > 0),
  muscle_mass_kg    numeric check (muscle_mass_kg is null or muscle_mass_kg >= 0),
  fat_mass_kg       numeric check (fat_mass_kg is null or fat_mass_kg >= 0),
  body_fat_pct      numeric check (body_fat_pct is null or (body_fat_pct >= 0 and body_fat_pct <= 100)),
  notes             text,
  created_at        timestamptz not null default now()
);

create index if not exists idx_body_metrics_user_recorded
  on public.body_metrics (user_id, recorded_at desc);

-- ============================================================================
-- Row Level Security (RLS)
-- ============================================================================
alter table public.workouts enable row level security;
alter table public.gym_exercises enable row level security;
alter table public.gym_sets enable row level security;
alter table public.body_metrics enable row level security;

-- Workouts policies
drop policy if exists "Users can view own workouts" on public.workouts;
create policy "Users can view own workouts"
  on public.workouts for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own workouts" on public.workouts;
create policy "Users can insert own workouts"
  on public.workouts for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own workouts" on public.workouts;
create policy "Users can update own workouts"
  on public.workouts for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own workouts" on public.workouts;
create policy "Users can delete own workouts"
  on public.workouts for delete
  using (auth.uid() = user_id);

-- Gym Exercises policies (scoped via parent workout ownership)
drop policy if exists "Users can view own gym exercises" on public.gym_exercises;
create policy "Users can view own gym exercises"
  on public.gym_exercises for select
  using (
    exists (
      select 1 from public.workouts w
      where w.id = gym_exercises.workout_id
        and w.user_id = auth.uid()
    )
  );

drop policy if exists "Users can insert own gym exercises" on public.gym_exercises;
create policy "Users can insert own gym exercises"
  on public.gym_exercises for insert
  with check (
    exists (
      select 1 from public.workouts w
      where w.id = gym_exercises.workout_id
        and w.user_id = auth.uid()
    )
  );

drop policy if exists "Users can update own gym exercises" on public.gym_exercises;
create policy "Users can update own gym exercises"
  on public.gym_exercises for update
  using (
    exists (
      select 1 from public.workouts w
      where w.id = gym_exercises.workout_id
        and w.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.workouts w
      where w.id = gym_exercises.workout_id
        and w.user_id = auth.uid()
    )
  );

drop policy if exists "Users can delete own gym exercises" on public.gym_exercises;
create policy "Users can delete own gym exercises"
  on public.gym_exercises for delete
  using (
    exists (
      select 1 from public.workouts w
      where w.id = gym_exercises.workout_id
        and w.user_id = auth.uid()
    )
  );

-- Gym Sets policies (scoped via parent exercise -> workout ownership)
drop policy if exists "Users can view own gym sets" on public.gym_sets;
create policy "Users can view own gym sets"
  on public.gym_sets for select
  using (
    exists (
      select 1
      from public.gym_exercises e
      join public.workouts w on w.id = e.workout_id
      where e.id = gym_sets.exercise_id
        and w.user_id = auth.uid()
    )
  );

drop policy if exists "Users can insert own gym sets" on public.gym_sets;
create policy "Users can insert own gym sets"
  on public.gym_sets for insert
  with check (
    exists (
      select 1
      from public.gym_exercises e
      join public.workouts w on w.id = e.workout_id
      where e.id = gym_sets.exercise_id
        and w.user_id = auth.uid()
    )
  );

drop policy if exists "Users can update own gym sets" on public.gym_sets;
create policy "Users can update own gym sets"
  on public.gym_sets for update
  using (
    exists (
      select 1
      from public.gym_exercises e
      join public.workouts w on w.id = e.workout_id
      where e.id = gym_sets.exercise_id
        and w.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from public.gym_exercises e
      join public.workouts w on w.id = e.workout_id
      where e.id = gym_sets.exercise_id
        and w.user_id = auth.uid()
    )
  );

drop policy if exists "Users can delete own gym sets" on public.gym_sets;
create policy "Users can delete own gym sets"
  on public.gym_sets for delete
  using (
    exists (
      select 1
      from public.gym_exercises e
      join public.workouts w on w.id = e.workout_id
      where e.id = gym_sets.exercise_id
        and w.user_id = auth.uid()
    )
  );

-- Body Metrics policies
drop policy if exists "Users can view own body metrics" on public.body_metrics;
create policy "Users can view own body metrics"
  on public.body_metrics for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own body metrics" on public.body_metrics;
create policy "Users can insert own body metrics"
  on public.body_metrics for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own body metrics" on public.body_metrics;
create policy "Users can update own body metrics"
  on public.body_metrics for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own body metrics" on public.body_metrics;
create policy "Users can delete own body metrics"
  on public.body_metrics for delete
  using (auth.uid() = user_id);
