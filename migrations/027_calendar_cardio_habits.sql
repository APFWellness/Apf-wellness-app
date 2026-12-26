-- Coach calendar: skip a programmed workout, schedule cardio, and repeat habits.

create table if not exists client_workout_skips (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete cascade,
  workout_id uuid not null references workouts(id) on delete cascade,
  skipped_on date not null,
  unique (client_id, workout_id, skipped_on)
);

create table if not exists client_cardio_sessions (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete cascade,
  series_id uuid,
  scheduled_on date not null,
  activity text not null,
  duration_min numeric not null,
  distance_mi numeric,
  notes text not null default '',
  actual_duration_min numeric,
  actual_distance_mi numeric,
  completed boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists client_cardio_sessions_client_day_idx
  on client_cardio_sessions (client_id, scheduled_on);

alter table habits add column if not exists notes text not null default '';
alter table habits add column if not exists target text not null default '';
alter table habits add column if not exists starts_on date;
alter table habits add column if not exists ends_on date;
alter table habits add column if not exists repeat_mode text;
alter table habits add column if not exists weekdays integer[];
alter table habits add column if not exists interval_days integer;
