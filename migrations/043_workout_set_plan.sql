-- Optional per-set prescribed reps and rest. An empty plan keeps the move-level values for every set.
alter table workout_exercises add column if not exists set_plan jsonb not null default '[]'::jsonb;
