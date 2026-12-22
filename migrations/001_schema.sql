create table if not exists coaches (
  id uuid primary key default gen_random_uuid(),
  scope text not null,
  name text not null,
  email text not null,
  title text not null,
  bio text not null default ''
);

create table if not exists programs (
  id uuid primary key default gen_random_uuid(),
  scope text not null,
  name text not null,
  description text not null default '',
  days_per_week integer not null,
  duration_weeks integer not null,
  location text not null default 'studio',
  is_premade boolean not null default false,
  price_monthly_cents integer not null default 4900,
  price_yearly_cents integer not null default 29900
);

create table if not exists media (
  id uuid primary key default gen_random_uuid(),
  scope text not null,
  mime text not null,
  filename text not null,
  bytes bytea not null,
  created_at timestamptz not null default now()
);

create table if not exists exercises (
  id uuid primary key default gen_random_uuid(),
  scope text not null,
  name text not null,
  muscle_group text not null,
  equipment text not null,
  cues text not null default '',
  video_url text,
  media_id uuid references media(id)
);

create table if not exists clients (
  id uuid primary key default gen_random_uuid(),
  scope text not null,
  name text not null,
  email text not null,
  coach_id uuid not null references coaches(id),
  membership text not null,
  program_id uuid references programs(id),
  status text not null default 'active',
  calorie_target integer not null default 1800,
  protein_target integer not null default 120,
  carb_target integer not null default 160,
  fat_target integer not null default 55,
  notes text not null default '',
  start_date date not null,
  current_week integer not null default 1
);

create table if not exists workouts (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references programs(id) on delete cascade,
  week_number integer not null,
  day_number integer not null,
  weekday integer not null,
  name text not null,
  focus text not null default ''
);

create table if not exists workout_exercises (
  id uuid primary key default gen_random_uuid(),
  workout_id uuid not null references workouts(id) on delete cascade,
  exercise_id uuid not null references exercises(id),
  sort_order integer not null,
  is_finisher boolean not null default false,
  sets integer not null,
  reps text not null,
  target_load text not null default '',
  target_rpe text not null default '',
  rest_seconds integer not null default 90,
  notes text not null default ''
);

create table if not exists workout_sessions (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete cascade,
  workout_id uuid not null references workouts(id),
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  status text not null default 'in_progress'
);

create table if not exists set_logs (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references workout_sessions(id) on delete cascade,
  workout_exercise_id uuid not null references workout_exercises(id) on delete cascade,
  set_number integer not null,
  weight numeric,
  reps integer,
  completed boolean not null default false,
  unique (session_id, workout_exercise_id, set_number)
);

create table if not exists nutrition_logs (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete cascade,
  logged_on date not null,
  meal_type text not null,
  food_name text not null,
  calories numeric not null,
  protein numeric not null,
  carbs numeric not null,
  fats numeric not null,
  created_at timestamptz not null default now()
);

create table if not exists saved_foods (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete cascade,
  food_name text not null,
  calories numeric not null,
  protein numeric not null,
  carbs numeric not null,
  fats numeric not null
);

create table if not exists habits (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete cascade,
  name text not null,
  sort_order integer not null
);

create table if not exists habit_logs (
  id uuid primary key default gen_random_uuid(),
  habit_id uuid not null references habits(id) on delete cascade,
  client_id uuid not null references clients(id) on delete cascade,
  logged_on date not null,
  completed boolean not null default true,
  unique (habit_id, logged_on)
);

create table if not exists body_stats (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete cascade,
  logged_on date not null,
  weight numeric,
  body_fat_pct numeric,
  skeletal_muscle_mass numeric,
  notes text not null default ''
);

create table if not exists progress_photos (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete cascade,
  logged_on date not null,
  caption text not null default '',
  media_id uuid references media(id)
);

create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete cascade,
  coach_id uuid not null references coaches(id),
  sender_role text not null,
  sender_name text not null,
  body text not null,
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create table if not exists viewer_prefs (
  viewer_sub text not null,
  scope text not null,
  view_mode text not null default 'coach',
  active_client_id uuid,
  primary key (viewer_sub, scope)
);

create table if not exists checkout_orders (
  id uuid primary key default gen_random_uuid(),
  scope text not null,
  program_id uuid not null references programs(id),
  buyer_name text not null,
  buyer_email text not null,
  buyer_state text not null,
  plan text not null,
  promo_code text,
  subtotal_cents integer not null,
  tax_cents integer not null,
  total_cents integer not null,
  tax_label text not null,
  status text not null default 'demo_paid',
  created_at timestamptz not null default now()
);

create index if not exists coaches_scope_idx on coaches (scope);
create index if not exists clients_scope_idx on clients (scope);
create index if not exists programs_scope_idx on programs (scope);
create index if not exists exercises_scope_idx on exercises (scope);
create index if not exists workouts_program_idx on workouts (program_id, week_number, day_number);
create index if not exists nutrition_client_day_idx on nutrition_logs (client_id, logged_on);
create index if not exists messages_client_idx on messages (client_id, created_at);
create index if not exists sessions_client_idx on workout_sessions (client_id, started_at);
