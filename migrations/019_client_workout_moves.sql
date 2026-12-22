-- Per-client date moves for scheduled workouts. The program template stays unchanged.

create table if not exists client_workout_moves (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete cascade,
  workout_id uuid not null references workouts(id) on delete cascade,
  original_on date not null,
  scheduled_on date not null,
  created_at timestamptz not null default now(),
  unique (client_id, workout_id, original_on)
);

create index if not exists client_workout_moves_client_day_idx
  on client_workout_moves (client_id, scheduled_on);
