-- Persistent setup notes for one client and one exercise, shared across workouts.
create table if not exists client_move_notes (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete cascade,
  note_key text not null,
  exercise_id uuid references exercises(id) on delete cascade,
  exercise_name text not null,
  note text not null,
  updated_at timestamptz not null default now(),
  unique (client_id, note_key)
);

create index if not exists client_move_notes_client_idx
  on client_move_notes (client_id);
