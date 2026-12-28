-- Pending exercise substitutions chosen on the workout preview, before Start.
-- Copied onto the session when the client starts the workout.

create table if not exists workout_preview_substitutions (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete cascade,
  workout_id uuid not null references workouts(id) on delete cascade,
  workout_exercise_id uuid not null references workout_exercises(id) on delete cascade,
  original_exercise_id uuid references exercises(id),
  original_exercise_name text not null,
  substitute_exercise_id uuid references exercises(id),
  substitute_exercise_name text not null,
  created_at timestamptz not null default now(),
  unique (client_id, workout_id, workout_exercise_id)
);

create index if not exists workout_preview_substitutions_client_idx
  on workout_preview_substitutions (client_id, workout_id);
