-- Durable history of substitutes a client picked for an original move.
-- Current session and preview swaps can be reverted; this log keeps recent picks.

create table if not exists exercise_substitute_picks (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete cascade,
  original_exercise_id uuid references exercises(id),
  original_exercise_name text not null,
  substitute_exercise_id uuid references exercises(id),
  substitute_exercise_name text not null,
  created_at timestamptz not null default now()
);

create index if not exists exercise_substitute_picks_client_idx
  on exercise_substitute_picks (client_id, created_at desc);
