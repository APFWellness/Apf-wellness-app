-- Session-only exercise substitutions and last-time lift history support.

create table if not exists session_exercise_substitutions (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references workout_sessions(id) on delete cascade,
  workout_exercise_id uuid not null references workout_exercises(id) on delete cascade,
  original_exercise_id uuid references exercises(id),
  original_exercise_name text not null,
  substitute_exercise_id uuid references exercises(id),
  substitute_exercise_name text not null,
  created_at timestamptz not null default now(),
  unique (session_id, workout_exercise_id)
);

create index if not exists session_exercise_substitutions_session_idx
  on session_exercise_substitutions (session_id);

alter table set_logs add column if not exists substituted_from_exercise_name text;
alter table set_logs add column if not exists substitute_exercise_id uuid references exercises(id);
alter table set_logs add column if not exists substitute_exercise_name text;
