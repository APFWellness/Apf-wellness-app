-- History of client macro goal changes, including the coach or client note.

create table if not exists macro_goal_history (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete cascade,
  changed_by_user_id text not null,
  changed_by_name text not null,
  changed_by_kind text not null,
  changed_at timestamptz not null default now(),
  day_scope text not null default 'All Days',
  prev_calories numeric,
  prev_protein numeric,
  prev_carbs numeric,
  prev_fat numeric,
  prev_fiber numeric,
  prev_sodium numeric,
  new_calories numeric,
  new_protein numeric,
  new_carbs numeric,
  new_fat numeric,
  new_fiber numeric,
  new_sodium numeric,
  note text not null default ''
);

create index if not exists macro_goal_history_client_idx
  on macro_goal_history (client_id, changed_at desc);
