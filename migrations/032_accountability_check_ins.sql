-- Repeatable accountability check-in tasks and submitted check-in forms.

create table if not exists check_in_series (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete cascade,
  title text not null default 'Accountability Check-In',
  instructions text not null default '',
  starts_on date not null,
  ends_on date,
  occurrence_count integer,
  repeat_mode text not null default 'once',
  weekdays integer[],
  interval_days integer,
  created_at timestamptz not null default now()
);

create table if not exists check_in_exceptions (
  id uuid primary key default gen_random_uuid(),
  series_id uuid not null references check_in_series(id) on delete cascade,
  original_on date not null,
  scheduled_on date,
  unique (series_id, original_on)
);

create table if not exists check_in_submissions (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete cascade,
  series_id uuid references check_in_series(id) on delete set null,
  scheduled_on date not null,
  submitted_on date not null,
  energy integer not null,
  sleep_quality integer not null,
  stress_level integer not null,
  workout_consistency integer not null,
  nutrition_adherence integer not null,
  wins text not null default '',
  challenges text not null default '',
  recovery text not null default '',
  focus text not null default '',
  created_at timestamptz not null default now(),
  unique (client_id, series_id, scheduled_on)
);

create index if not exists check_in_series_client_idx on check_in_series (client_id, starts_on);
create index if not exists check_in_submissions_client_idx on check_in_submissions (client_id, scheduled_on desc);
