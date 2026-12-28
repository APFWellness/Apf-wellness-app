-- A client or trainer can keep a substitute for the rest of that client's own program.
-- Shared coach templates stay unchanged, and completed sessions keep the moves performed.

alter table workout_preview_substitutions add column if not exists scope text not null default 'today';
alter table session_exercise_substitutions add column if not exists scope text not null default 'today';

create table if not exists client_program_substitutions (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete cascade,
  original_exercise_id uuid references exercises(id),
  original_exercise_name text not null,
  substitute_exercise_id uuid references exercises(id),
  substitute_exercise_name text not null,
  created_at timestamptz not null default now()
);

create index if not exists client_program_substitutions_client_idx
  on client_program_substitutions (client_id);
