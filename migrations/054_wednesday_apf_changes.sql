-- Wednesday APF changes. Additive only: existing clients, logs, and programs stay.

update set_logs set weight_unit = 'other' where weight_unit = 'band';

alter table food_library add column if not exists serving_grams numeric;
alter table food_library add column if not exists serving_ml numeric;
update food_library set serving_grams = serving_qty where serving_grams is null and lower(serving_unit) = 'g';
update food_library set serving_grams = serving_qty * 28.3495 where serving_grams is null and lower(serving_unit) = 'oz';
update food_library set serving_ml = serving_qty * 240 where serving_ml is null and lower(serving_unit) = 'cup';
update food_library set serving_grams = 50 where serving_grams is null and lower(name) = 'egg, large';
update food_library set serving_grams = 118 where serving_grams is null and lower(name) = 'banana';
update food_library set serving_grams = 182 where serving_grams is null and lower(name) = 'apple';

alter table exercises add column if not exists tracking text not null default 'strength';
update exercises set tracking = 'cardio'
where tracking = 'strength'
  and (
    muscle_group ilike '%cardio%'
    or lower(name) in ('walking','treadmill','incline treadmill','incline treadmill walk','running','cycling','elliptical','stairmaster','rowing','swimming','hiking')
  );

alter table set_logs add column if not exists duration_seconds numeric;
alter table set_logs add column if not exists speed text not null default '';
alter table set_logs add column if not exists resistance text not null default '';
alter table client_cardio_sessions add column if not exists speed text not null default '';
alter table client_cardio_sessions add column if not exists resistance text not null default '';
alter table workout_exercises add column if not exists main_lift text;

create table if not exists client_goals (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete cascade,
  kind text not null,
  title text not null,
  exercise_name text not null default '',
  target_value numeric,
  target_reps integer,
  unit text not null default '',
  ends_on date not null,
  created_by text not null default 'trainer',
  created_at timestamptz not null default now()
);

create table if not exists check_in_reviews (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete cascade,
  series_id uuid not null references check_in_series(id) on delete cascade,
  scheduled_on date not null,
  done boolean not null default false,
  notes text not null default '',
  reviewed_by text not null default '',
  updated_at timestamptz not null default now(),
  unique (series_id, scheduled_on)
);

create table if not exists habit_library (
  id uuid primary key default gen_random_uuid(),
  scope text not null,
  name text not null,
  target text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now()
);
create unique index if not exists habit_library_scope_name_idx on habit_library (scope, lower(name));

create table if not exists program_habits (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references programs(id) on delete cascade,
  name text not null,
  target text not null default '',
  notes text not null default ''
);

create table if not exists client_program_subscriptions (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete cascade,
  program_id uuid not null references programs(id) on delete cascade,
  source_program_id uuid,
  starts_on date not null,
  ends_on date not null,
  created_at timestamptz not null default now()
);
create index if not exists client_program_subscriptions_client_idx on client_program_subscriptions (client_id, starts_on);

create table if not exists client_lift_maxes (
  client_id uuid not null references clients(id) on delete cascade,
  lift text not null,
  one_rm_lb numeric not null,
  source text not null default 'logged',
  updated_at timestamptz not null default now(),
  primary key (client_id, lift)
);

-- Keep the newest in-progress workout and close older duplicates without deleting their set logs.
update workout_sessions s
set status = 'closed'
where s.status = 'in_progress'
  and s.id <> (
    select s2.id from workout_sessions s2
    where s2.client_id = s.client_id and s2.status = 'in_progress'
    order by s2.started_at desc
    limit 1
  );

insert into client_program_subscriptions (id, client_id, program_id, starts_on, ends_on)
select md5('primary-sub-' || c.id::text)::uuid, c.id, c.program_id,
  coalesce(ph.starts_on, c.start_date, current_date),
  coalesce(ph.ends_on, coalesce(ph.starts_on, c.start_date, current_date) + ((coalesce(p.duration_weeks, 4) * 7) - 1))
from clients c
join programs p on p.id = c.program_id
left join program_phases ph on ph.id = p.current_phase_id
where c.program_id is not null
  and not exists (
    select 1 from client_program_subscriptions s where s.client_id = c.id and s.program_id = c.program_id
  );

do $$
declare
  scope_name text;
  exercise_id uuid;
begin
  foreach scope_name in array array['production', 'preview'] loop
    if not exists (select 1 from coaches where scope = scope_name) and scope_name = 'preview' then
      continue;
    end if;
    if not exists (
      select 1 from exercises where scope = scope_name and lower(name) = lower('Squish the Bug (Cable Glute Rotation)')
    ) then
      insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url, tracking)
      values (
        md5('squish-the-bug-' || scope_name)::uuid,
        scope_name,
        'Squish the Bug (Cable Glute Rotation)',
        'Glutes',
        'Cable machine, cable handle (held in the hand)',
        E'Set a cable handle at the lowest setting and stand in a staggered stance with your side angled at 45 degrees to the machine.\nPut all your weight on your front leg. Lift your back heel; that foot only pivots and holds no weight.\nRotate your hips and chest away from your standing leg, driving your standing leg into the ground.\nPivot on the ball of your back foot, like you''re squishing a bug.\nMove the cable across your body with the glutes of the standing leg, not by pulling it.\nSlowly control the cable as you turn back to the start. Keep it slow and controlled.',
        'https://youtu.be/24jYx-8s6ec',
        'strength'
      );
    end if;

    select id into exercise_id from exercises
    where scope = scope_name and lower(name) = 'conventional deadlift'
    order by (video_url is not null and video_url <> '') desc limit 1;
    if exercise_id is null then
      insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url, tracking)
      values (
        md5('conventional-deadlift-' || scope_name)::uuid,
        scope_name,
        'Conventional Deadlift',
        'Posterior chain',
        'Barbell',
        'Bar over mid-foot, brace, and push the floor away. Keep the bar close and stand tall without leaning back.',
        'https://www.youtube.com/watch?v=1nvAUJVmFZY',
        'strength'
      );
    else
      update exercises
      set video_url = coalesce(nullif(video_url, ''), 'https://www.youtube.com/watch?v=1nvAUJVmFZY')
      where id = exercise_id;
    end if;
  end loop;
end $$;


do $$
declare
  scope_name text;
  meet_program_id uuid;
  phase_id uuid;
  workout_id uuid;
  exercise_id uuid;
  week_no integer;
begin
  foreach scope_name in array array['production', 'preview'] loop
    if scope_name = 'preview' and not exists (select 1 from coaches where scope = 'preview') then
      continue;
    end if;
    meet_program_id := md5('powerlifting-meet-prep-' || scope_name)::uuid;
    phase_id := md5('powerlifting-meet-prep-phase-' || scope_name)::uuid;
    insert into programs (id, scope, name, description, days_per_week, duration_weeks, location, is_premade, price_monthly_cents, price_yearly_cents, current_phase_id, program_kind)
    values (meet_program_id, scope_name, 'Powerlifting meet prep', '13-week meet prep: accumulation, intensification, peaking, taper, and competition week.', 4, 13, 'studio', true, 0, 0, phase_id, 'master')
    on conflict (id) do update set duration_weeks = 13, description = excluded.description, current_phase_id = excluded.current_phase_id;
    insert into program_phases (id, program_id, name, phase_number, duration_weeks, sort_order, note)
    values (phase_id, meet_program_id, 'Meet prep', 1, 13, 1, 'Weeks 1-4 accumulation, 5-8 intensification, 9-11 peaking, 12 taper, 13 competition week.')
    on conflict (id) do update set duration_weeks = 13, note = excluded.note;
    insert into program_calendar (id, program_id, weekday, label, workout_name) values
      (md5(meet_program_id::text || '-cal-1')::uuid, meet_program_id, 1, 'Squat', 'Squat'),
      (md5(meet_program_id::text || '-cal-2')::uuid, meet_program_id, 2, 'Bench', 'Bench'),
      (md5(meet_program_id::text || '-cal-4')::uuid, meet_program_id, 4, 'Deadlift', 'Deadlift'),
      (md5(meet_program_id::text || '-cal-5')::uuid, meet_program_id, 5, 'Bench volume', 'Bench volume')
    on conflict (program_id, weekday) do update set label = excluded.label, workout_name = excluded.workout_name;

    workout_id := md5(meet_program_id::text || '-w1-d1')::uuid;
    insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
    values (workout_id, meet_program_id, phase_id, 1, 1, 1, 'Squat', 'Week 1 · 70%', 70, 'Main lift uses the week percentage of the current 1RM. Warm up before the working sets.')
    on conflict (id) do update set weekday = excluded.weekday, focus = excluded.focus, instruction = excluded.instruction;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Back Squat') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, main_lift)
      values (md5(workout_id::text || '-1')::uuid, workout_id, exercise_id, 1, 4, '6', '70%', 180, 'squat')
      on conflict (id) do update set sets = excluded.sets, reps = excluded.reps, target_load = excluded.target_load, main_lift = excluded.main_lift;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Pendlay Row') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-2')::uuid, workout_id, exercise_id, 2, 3, '8', '', 90)
      on conflict (id) do nothing;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Hip Thrust') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-3')::uuid, workout_id, exercise_id, 3, 3, '8', '', 90)
      on conflict (id) do nothing;
    end if;
    workout_id := md5(meet_program_id::text || '-w1-d2')::uuid;
    insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
    values (workout_id, meet_program_id, phase_id, 1, 2, 2, 'Bench', 'Week 1 · 70%', 70, 'Main lift uses the week percentage of the current 1RM. Warm up before the working sets.')
    on conflict (id) do update set weekday = excluded.weekday, focus = excluded.focus, instruction = excluded.instruction;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Bench Press') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, main_lift)
      values (md5(workout_id::text || '-1')::uuid, workout_id, exercise_id, 1, 4, '6', '70%', 180, 'bench')
      on conflict (id) do update set sets = excluded.sets, reps = excluded.reps, target_load = excluded.target_load, main_lift = excluded.main_lift;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Lat Pulldown Machine Wide Grip') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-2')::uuid, workout_id, exercise_id, 2, 3, '10', '', 90)
      on conflict (id) do nothing;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Cable Rope Face Pull') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-3')::uuid, workout_id, exercise_id, 3, 3, '12', '', 90)
      on conflict (id) do nothing;
    end if;
    workout_id := md5(meet_program_id::text || '-w1-d3')::uuid;
    insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
    values (workout_id, meet_program_id, phase_id, 1, 3, 4, 'Deadlift', 'Week 1 · 70%', 70, 'Main lift uses the week percentage of the current 1RM. Warm up before the working sets.')
    on conflict (id) do update set weekday = excluded.weekday, focus = excluded.focus, instruction = excluded.instruction;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Conventional Deadlift') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, main_lift)
      values (md5(workout_id::text || '-1')::uuid, workout_id, exercise_id, 1, 4, '6', '70%', 180, 'deadlift')
      on conflict (id) do update set sets = excluded.sets, reps = excluded.reps, target_load = excluded.target_load, main_lift = excluded.main_lift;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Romanian Deadlift') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-2')::uuid, workout_id, exercise_id, 2, 3, '6', '', 90)
      on conflict (id) do nothing;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Pull Up') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-3')::uuid, workout_id, exercise_id, 3, 3, '6', '', 90)
      on conflict (id) do nothing;
    end if;
    workout_id := md5(meet_program_id::text || '-w1-d4')::uuid;
    insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
    values (workout_id, meet_program_id, phase_id, 1, 4, 5, 'Bench volume', 'Week 1 · 70%', 70, 'Main lift uses the week percentage of the current 1RM. Warm up before the working sets.')
    on conflict (id) do update set weekday = excluded.weekday, focus = excluded.focus, instruction = excluded.instruction;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Pause Bench Press') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, main_lift)
      values (md5(workout_id::text || '-1')::uuid, workout_id, exercise_id, 1, 4, '6', '70%', 180, 'bench')
      on conflict (id) do update set sets = excluded.sets, reps = excluded.reps, target_load = excluded.target_load, main_lift = excluded.main_lift;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Overhead Press') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-2')::uuid, workout_id, exercise_id, 2, 3, '6', '', 90)
      on conflict (id) do nothing;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Reverse Grip Barbell Row') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-3')::uuid, workout_id, exercise_id, 3, 3, '8', '', 90)
      on conflict (id) do nothing;
    end if;
    workout_id := md5(meet_program_id::text || '-w2-d1')::uuid;
    insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
    values (workout_id, meet_program_id, phase_id, 2, 1, 1, 'Squat', 'Week 2 · 72%', 70, 'Main lift uses the week percentage of the current 1RM. Warm up before the working sets.')
    on conflict (id) do update set weekday = excluded.weekday, focus = excluded.focus, instruction = excluded.instruction;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Back Squat') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, main_lift)
      values (md5(workout_id::text || '-1')::uuid, workout_id, exercise_id, 1, 4, '6', '72%', 180, 'squat')
      on conflict (id) do update set sets = excluded.sets, reps = excluded.reps, target_load = excluded.target_load, main_lift = excluded.main_lift;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Pendlay Row') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-2')::uuid, workout_id, exercise_id, 2, 3, '8', '', 90)
      on conflict (id) do nothing;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Hip Thrust') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-3')::uuid, workout_id, exercise_id, 3, 3, '8', '', 90)
      on conflict (id) do nothing;
    end if;
    workout_id := md5(meet_program_id::text || '-w2-d2')::uuid;
    insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
    values (workout_id, meet_program_id, phase_id, 2, 2, 2, 'Bench', 'Week 2 · 72%', 70, 'Main lift uses the week percentage of the current 1RM. Warm up before the working sets.')
    on conflict (id) do update set weekday = excluded.weekday, focus = excluded.focus, instruction = excluded.instruction;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Bench Press') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, main_lift)
      values (md5(workout_id::text || '-1')::uuid, workout_id, exercise_id, 1, 4, '6', '72%', 180, 'bench')
      on conflict (id) do update set sets = excluded.sets, reps = excluded.reps, target_load = excluded.target_load, main_lift = excluded.main_lift;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Lat Pulldown Machine Wide Grip') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-2')::uuid, workout_id, exercise_id, 2, 3, '10', '', 90)
      on conflict (id) do nothing;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Cable Rope Face Pull') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-3')::uuid, workout_id, exercise_id, 3, 3, '12', '', 90)
      on conflict (id) do nothing;
    end if;
    workout_id := md5(meet_program_id::text || '-w2-d3')::uuid;
    insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
    values (workout_id, meet_program_id, phase_id, 2, 3, 4, 'Deadlift', 'Week 2 · 72%', 70, 'Main lift uses the week percentage of the current 1RM. Warm up before the working sets.')
    on conflict (id) do update set weekday = excluded.weekday, focus = excluded.focus, instruction = excluded.instruction;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Conventional Deadlift') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, main_lift)
      values (md5(workout_id::text || '-1')::uuid, workout_id, exercise_id, 1, 4, '6', '72%', 180, 'deadlift')
      on conflict (id) do update set sets = excluded.sets, reps = excluded.reps, target_load = excluded.target_load, main_lift = excluded.main_lift;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Romanian Deadlift') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-2')::uuid, workout_id, exercise_id, 2, 3, '6', '', 90)
      on conflict (id) do nothing;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Pull Up') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-3')::uuid, workout_id, exercise_id, 3, 3, '6', '', 90)
      on conflict (id) do nothing;
    end if;
    workout_id := md5(meet_program_id::text || '-w2-d4')::uuid;
    insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
    values (workout_id, meet_program_id, phase_id, 2, 4, 5, 'Bench volume', 'Week 2 · 72%', 70, 'Main lift uses the week percentage of the current 1RM. Warm up before the working sets.')
    on conflict (id) do update set weekday = excluded.weekday, focus = excluded.focus, instruction = excluded.instruction;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Pause Bench Press') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, main_lift)
      values (md5(workout_id::text || '-1')::uuid, workout_id, exercise_id, 1, 4, '6', '72%', 180, 'bench')
      on conflict (id) do update set sets = excluded.sets, reps = excluded.reps, target_load = excluded.target_load, main_lift = excluded.main_lift;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Overhead Press') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-2')::uuid, workout_id, exercise_id, 2, 3, '6', '', 90)
      on conflict (id) do nothing;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Reverse Grip Barbell Row') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-3')::uuid, workout_id, exercise_id, 3, 3, '8', '', 90)
      on conflict (id) do nothing;
    end if;
    workout_id := md5(meet_program_id::text || '-w3-d1')::uuid;
    insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
    values (workout_id, meet_program_id, phase_id, 3, 1, 1, 'Squat', 'Week 3 · 74%', 70, 'Main lift uses the week percentage of the current 1RM. Warm up before the working sets.')
    on conflict (id) do update set weekday = excluded.weekday, focus = excluded.focus, instruction = excluded.instruction;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Back Squat') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, main_lift)
      values (md5(workout_id::text || '-1')::uuid, workout_id, exercise_id, 1, 5, '5', '74%', 180, 'squat')
      on conflict (id) do update set sets = excluded.sets, reps = excluded.reps, target_load = excluded.target_load, main_lift = excluded.main_lift;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Pendlay Row') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-2')::uuid, workout_id, exercise_id, 2, 3, '8', '', 90)
      on conflict (id) do nothing;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Hip Thrust') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-3')::uuid, workout_id, exercise_id, 3, 3, '8', '', 90)
      on conflict (id) do nothing;
    end if;
    workout_id := md5(meet_program_id::text || '-w3-d2')::uuid;
    insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
    values (workout_id, meet_program_id, phase_id, 3, 2, 2, 'Bench', 'Week 3 · 74%', 70, 'Main lift uses the week percentage of the current 1RM. Warm up before the working sets.')
    on conflict (id) do update set weekday = excluded.weekday, focus = excluded.focus, instruction = excluded.instruction;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Bench Press') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, main_lift)
      values (md5(workout_id::text || '-1')::uuid, workout_id, exercise_id, 1, 5, '5', '74%', 180, 'bench')
      on conflict (id) do update set sets = excluded.sets, reps = excluded.reps, target_load = excluded.target_load, main_lift = excluded.main_lift;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Lat Pulldown Machine Wide Grip') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-2')::uuid, workout_id, exercise_id, 2, 3, '10', '', 90)
      on conflict (id) do nothing;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Cable Rope Face Pull') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-3')::uuid, workout_id, exercise_id, 3, 3, '12', '', 90)
      on conflict (id) do nothing;
    end if;
    workout_id := md5(meet_program_id::text || '-w3-d3')::uuid;
    insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
    values (workout_id, meet_program_id, phase_id, 3, 3, 4, 'Deadlift', 'Week 3 · 74%', 70, 'Main lift uses the week percentage of the current 1RM. Warm up before the working sets.')
    on conflict (id) do update set weekday = excluded.weekday, focus = excluded.focus, instruction = excluded.instruction;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Conventional Deadlift') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, main_lift)
      values (md5(workout_id::text || '-1')::uuid, workout_id, exercise_id, 1, 5, '5', '74%', 180, 'deadlift')
      on conflict (id) do update set sets = excluded.sets, reps = excluded.reps, target_load = excluded.target_load, main_lift = excluded.main_lift;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Romanian Deadlift') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-2')::uuid, workout_id, exercise_id, 2, 3, '6', '', 90)
      on conflict (id) do nothing;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Pull Up') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-3')::uuid, workout_id, exercise_id, 3, 3, '6', '', 90)
      on conflict (id) do nothing;
    end if;
    workout_id := md5(meet_program_id::text || '-w3-d4')::uuid;
    insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
    values (workout_id, meet_program_id, phase_id, 3, 4, 5, 'Bench volume', 'Week 3 · 74%', 70, 'Main lift uses the week percentage of the current 1RM. Warm up before the working sets.')
    on conflict (id) do update set weekday = excluded.weekday, focus = excluded.focus, instruction = excluded.instruction;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Pause Bench Press') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, main_lift)
      values (md5(workout_id::text || '-1')::uuid, workout_id, exercise_id, 1, 5, '5', '74%', 180, 'bench')
      on conflict (id) do update set sets = excluded.sets, reps = excluded.reps, target_load = excluded.target_load, main_lift = excluded.main_lift;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Overhead Press') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-2')::uuid, workout_id, exercise_id, 2, 3, '6', '', 90)
      on conflict (id) do nothing;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Reverse Grip Barbell Row') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-3')::uuid, workout_id, exercise_id, 3, 3, '8', '', 90)
      on conflict (id) do nothing;
    end if;
    workout_id := md5(meet_program_id::text || '-w4-d1')::uuid;
    insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
    values (workout_id, meet_program_id, phase_id, 4, 1, 1, 'Squat', 'Week 4 · 75%', 70, 'Main lift uses the week percentage of the current 1RM. Warm up before the working sets.')
    on conflict (id) do update set weekday = excluded.weekday, focus = excluded.focus, instruction = excluded.instruction;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Back Squat') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, main_lift)
      values (md5(workout_id::text || '-1')::uuid, workout_id, exercise_id, 1, 4, '6', '75%', 180, 'squat')
      on conflict (id) do update set sets = excluded.sets, reps = excluded.reps, target_load = excluded.target_load, main_lift = excluded.main_lift;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Pendlay Row') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-2')::uuid, workout_id, exercise_id, 2, 3, '8', '', 90)
      on conflict (id) do nothing;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Hip Thrust') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-3')::uuid, workout_id, exercise_id, 3, 3, '8', '', 90)
      on conflict (id) do nothing;
    end if;
    workout_id := md5(meet_program_id::text || '-w4-d2')::uuid;
    insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
    values (workout_id, meet_program_id, phase_id, 4, 2, 2, 'Bench', 'Week 4 · 75%', 70, 'Main lift uses the week percentage of the current 1RM. Warm up before the working sets.')
    on conflict (id) do update set weekday = excluded.weekday, focus = excluded.focus, instruction = excluded.instruction;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Bench Press') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, main_lift)
      values (md5(workout_id::text || '-1')::uuid, workout_id, exercise_id, 1, 4, '6', '75%', 180, 'bench')
      on conflict (id) do update set sets = excluded.sets, reps = excluded.reps, target_load = excluded.target_load, main_lift = excluded.main_lift;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Lat Pulldown Machine Wide Grip') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-2')::uuid, workout_id, exercise_id, 2, 3, '10', '', 90)
      on conflict (id) do nothing;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Cable Rope Face Pull') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-3')::uuid, workout_id, exercise_id, 3, 3, '12', '', 90)
      on conflict (id) do nothing;
    end if;
    workout_id := md5(meet_program_id::text || '-w4-d3')::uuid;
    insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
    values (workout_id, meet_program_id, phase_id, 4, 3, 4, 'Deadlift', 'Week 4 · 75%', 70, 'Main lift uses the week percentage of the current 1RM. Warm up before the working sets.')
    on conflict (id) do update set weekday = excluded.weekday, focus = excluded.focus, instruction = excluded.instruction;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Conventional Deadlift') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, main_lift)
      values (md5(workout_id::text || '-1')::uuid, workout_id, exercise_id, 1, 4, '6', '75%', 180, 'deadlift')
      on conflict (id) do update set sets = excluded.sets, reps = excluded.reps, target_load = excluded.target_load, main_lift = excluded.main_lift;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Romanian Deadlift') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-2')::uuid, workout_id, exercise_id, 2, 3, '6', '', 90)
      on conflict (id) do nothing;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Pull Up') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-3')::uuid, workout_id, exercise_id, 3, 3, '6', '', 90)
      on conflict (id) do nothing;
    end if;
    workout_id := md5(meet_program_id::text || '-w4-d4')::uuid;
    insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
    values (workout_id, meet_program_id, phase_id, 4, 4, 5, 'Bench volume', 'Week 4 · 75%', 70, 'Main lift uses the week percentage of the current 1RM. Warm up before the working sets.')
    on conflict (id) do update set weekday = excluded.weekday, focus = excluded.focus, instruction = excluded.instruction;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Pause Bench Press') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, main_lift)
      values (md5(workout_id::text || '-1')::uuid, workout_id, exercise_id, 1, 4, '6', '75%', 180, 'bench')
      on conflict (id) do update set sets = excluded.sets, reps = excluded.reps, target_load = excluded.target_load, main_lift = excluded.main_lift;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Overhead Press') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-2')::uuid, workout_id, exercise_id, 2, 3, '6', '', 90)
      on conflict (id) do nothing;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Reverse Grip Barbell Row') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-3')::uuid, workout_id, exercise_id, 3, 3, '8', '', 90)
      on conflict (id) do nothing;
    end if;
    workout_id := md5(meet_program_id::text || '-w5-d1')::uuid;
    insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
    values (workout_id, meet_program_id, phase_id, 5, 1, 1, 'Squat', 'Week 5 · 78%', 70, 'Main lift uses the week percentage of the current 1RM. Warm up before the working sets.')
    on conflict (id) do update set weekday = excluded.weekday, focus = excluded.focus, instruction = excluded.instruction;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Back Squat') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, main_lift)
      values (md5(workout_id::text || '-1')::uuid, workout_id, exercise_id, 1, 5, '4', '78%', 180, 'squat')
      on conflict (id) do update set sets = excluded.sets, reps = excluded.reps, target_load = excluded.target_load, main_lift = excluded.main_lift;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Pendlay Row') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-2')::uuid, workout_id, exercise_id, 2, 3, '8', '', 90)
      on conflict (id) do nothing;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Hip Thrust') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-3')::uuid, workout_id, exercise_id, 3, 3, '8', '', 90)
      on conflict (id) do nothing;
    end if;
    workout_id := md5(meet_program_id::text || '-w5-d2')::uuid;
    insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
    values (workout_id, meet_program_id, phase_id, 5, 2, 2, 'Bench', 'Week 5 · 78%', 70, 'Main lift uses the week percentage of the current 1RM. Warm up before the working sets.')
    on conflict (id) do update set weekday = excluded.weekday, focus = excluded.focus, instruction = excluded.instruction;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Bench Press') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, main_lift)
      values (md5(workout_id::text || '-1')::uuid, workout_id, exercise_id, 1, 5, '4', '78%', 180, 'bench')
      on conflict (id) do update set sets = excluded.sets, reps = excluded.reps, target_load = excluded.target_load, main_lift = excluded.main_lift;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Lat Pulldown Machine Wide Grip') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-2')::uuid, workout_id, exercise_id, 2, 3, '10', '', 90)
      on conflict (id) do nothing;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Cable Rope Face Pull') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-3')::uuid, workout_id, exercise_id, 3, 3, '12', '', 90)
      on conflict (id) do nothing;
    end if;
    workout_id := md5(meet_program_id::text || '-w5-d3')::uuid;
    insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
    values (workout_id, meet_program_id, phase_id, 5, 3, 4, 'Deadlift', 'Week 5 · 78%', 70, 'Main lift uses the week percentage of the current 1RM. Warm up before the working sets.')
    on conflict (id) do update set weekday = excluded.weekday, focus = excluded.focus, instruction = excluded.instruction;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Conventional Deadlift') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, main_lift)
      values (md5(workout_id::text || '-1')::uuid, workout_id, exercise_id, 1, 5, '4', '78%', 180, 'deadlift')
      on conflict (id) do update set sets = excluded.sets, reps = excluded.reps, target_load = excluded.target_load, main_lift = excluded.main_lift;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Romanian Deadlift') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-2')::uuid, workout_id, exercise_id, 2, 3, '6', '', 90)
      on conflict (id) do nothing;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Pull Up') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-3')::uuid, workout_id, exercise_id, 3, 3, '6', '', 90)
      on conflict (id) do nothing;
    end if;
    workout_id := md5(meet_program_id::text || '-w5-d4')::uuid;
    insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
    values (workout_id, meet_program_id, phase_id, 5, 4, 5, 'Bench volume', 'Week 5 · 78%', 70, 'Main lift uses the week percentage of the current 1RM. Warm up before the working sets.')
    on conflict (id) do update set weekday = excluded.weekday, focus = excluded.focus, instruction = excluded.instruction;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Pause Bench Press') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, main_lift)
      values (md5(workout_id::text || '-1')::uuid, workout_id, exercise_id, 1, 5, '4', '78%', 180, 'bench')
      on conflict (id) do update set sets = excluded.sets, reps = excluded.reps, target_load = excluded.target_load, main_lift = excluded.main_lift;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Overhead Press') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-2')::uuid, workout_id, exercise_id, 2, 3, '6', '', 90)
      on conflict (id) do nothing;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Reverse Grip Barbell Row') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-3')::uuid, workout_id, exercise_id, 3, 3, '8', '', 90)
      on conflict (id) do nothing;
    end if;
    workout_id := md5(meet_program_id::text || '-w6-d1')::uuid;
    insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
    values (workout_id, meet_program_id, phase_id, 6, 1, 1, 'Squat', 'Week 6 · 80%', 70, 'Main lift uses the week percentage of the current 1RM. Warm up before the working sets.')
    on conflict (id) do update set weekday = excluded.weekday, focus = excluded.focus, instruction = excluded.instruction;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Back Squat') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, main_lift)
      values (md5(workout_id::text || '-1')::uuid, workout_id, exercise_id, 1, 5, '4', '80%', 180, 'squat')
      on conflict (id) do update set sets = excluded.sets, reps = excluded.reps, target_load = excluded.target_load, main_lift = excluded.main_lift;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Pendlay Row') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-2')::uuid, workout_id, exercise_id, 2, 3, '8', '', 90)
      on conflict (id) do nothing;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Hip Thrust') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-3')::uuid, workout_id, exercise_id, 3, 3, '8', '', 90)
      on conflict (id) do nothing;
    end if;
    workout_id := md5(meet_program_id::text || '-w6-d2')::uuid;
    insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
    values (workout_id, meet_program_id, phase_id, 6, 2, 2, 'Bench', 'Week 6 · 80%', 70, 'Main lift uses the week percentage of the current 1RM. Warm up before the working sets.')
    on conflict (id) do update set weekday = excluded.weekday, focus = excluded.focus, instruction = excluded.instruction;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Bench Press') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, main_lift)
      values (md5(workout_id::text || '-1')::uuid, workout_id, exercise_id, 1, 5, '4', '80%', 180, 'bench')
      on conflict (id) do update set sets = excluded.sets, reps = excluded.reps, target_load = excluded.target_load, main_lift = excluded.main_lift;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Lat Pulldown Machine Wide Grip') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-2')::uuid, workout_id, exercise_id, 2, 3, '10', '', 90)
      on conflict (id) do nothing;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Cable Rope Face Pull') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-3')::uuid, workout_id, exercise_id, 3, 3, '12', '', 90)
      on conflict (id) do nothing;
    end if;
    workout_id := md5(meet_program_id::text || '-w6-d3')::uuid;
    insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
    values (workout_id, meet_program_id, phase_id, 6, 3, 4, 'Deadlift', 'Week 6 · 80%', 70, 'Main lift uses the week percentage of the current 1RM. Warm up before the working sets.')
    on conflict (id) do update set weekday = excluded.weekday, focus = excluded.focus, instruction = excluded.instruction;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Conventional Deadlift') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, main_lift)
      values (md5(workout_id::text || '-1')::uuid, workout_id, exercise_id, 1, 5, '4', '80%', 180, 'deadlift')
      on conflict (id) do update set sets = excluded.sets, reps = excluded.reps, target_load = excluded.target_load, main_lift = excluded.main_lift;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Romanian Deadlift') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-2')::uuid, workout_id, exercise_id, 2, 3, '6', '', 90)
      on conflict (id) do nothing;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Pull Up') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-3')::uuid, workout_id, exercise_id, 3, 3, '6', '', 90)
      on conflict (id) do nothing;
    end if;
    workout_id := md5(meet_program_id::text || '-w6-d4')::uuid;
    insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
    values (workout_id, meet_program_id, phase_id, 6, 4, 5, 'Bench volume', 'Week 6 · 80%', 70, 'Main lift uses the week percentage of the current 1RM. Warm up before the working sets.')
    on conflict (id) do update set weekday = excluded.weekday, focus = excluded.focus, instruction = excluded.instruction;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Pause Bench Press') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, main_lift)
      values (md5(workout_id::text || '-1')::uuid, workout_id, exercise_id, 1, 5, '4', '80%', 180, 'bench')
      on conflict (id) do update set sets = excluded.sets, reps = excluded.reps, target_load = excluded.target_load, main_lift = excluded.main_lift;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Overhead Press') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-2')::uuid, workout_id, exercise_id, 2, 3, '6', '', 90)
      on conflict (id) do nothing;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Reverse Grip Barbell Row') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-3')::uuid, workout_id, exercise_id, 3, 3, '8', '', 90)
      on conflict (id) do nothing;
    end if;
    workout_id := md5(meet_program_id::text || '-w7-d1')::uuid;
    insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
    values (workout_id, meet_program_id, phase_id, 7, 1, 1, 'Squat', 'Week 7 · 82%', 70, 'Main lift uses the week percentage of the current 1RM. Warm up before the working sets.')
    on conflict (id) do update set weekday = excluded.weekday, focus = excluded.focus, instruction = excluded.instruction;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Back Squat') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, main_lift)
      values (md5(workout_id::text || '-1')::uuid, workout_id, exercise_id, 1, 4, '4', '82%', 180, 'squat')
      on conflict (id) do update set sets = excluded.sets, reps = excluded.reps, target_load = excluded.target_load, main_lift = excluded.main_lift;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Pendlay Row') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-2')::uuid, workout_id, exercise_id, 2, 3, '8', '', 90)
      on conflict (id) do nothing;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Hip Thrust') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-3')::uuid, workout_id, exercise_id, 3, 3, '8', '', 90)
      on conflict (id) do nothing;
    end if;
    workout_id := md5(meet_program_id::text || '-w7-d2')::uuid;
    insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
    values (workout_id, meet_program_id, phase_id, 7, 2, 2, 'Bench', 'Week 7 · 82%', 70, 'Main lift uses the week percentage of the current 1RM. Warm up before the working sets.')
    on conflict (id) do update set weekday = excluded.weekday, focus = excluded.focus, instruction = excluded.instruction;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Bench Press') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, main_lift)
      values (md5(workout_id::text || '-1')::uuid, workout_id, exercise_id, 1, 4, '4', '82%', 180, 'bench')
      on conflict (id) do update set sets = excluded.sets, reps = excluded.reps, target_load = excluded.target_load, main_lift = excluded.main_lift;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Lat Pulldown Machine Wide Grip') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-2')::uuid, workout_id, exercise_id, 2, 3, '10', '', 90)
      on conflict (id) do nothing;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Cable Rope Face Pull') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-3')::uuid, workout_id, exercise_id, 3, 3, '12', '', 90)
      on conflict (id) do nothing;
    end if;
    workout_id := md5(meet_program_id::text || '-w7-d3')::uuid;
    insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
    values (workout_id, meet_program_id, phase_id, 7, 3, 4, 'Deadlift', 'Week 7 · 82%', 70, 'Main lift uses the week percentage of the current 1RM. Warm up before the working sets.')
    on conflict (id) do update set weekday = excluded.weekday, focus = excluded.focus, instruction = excluded.instruction;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Conventional Deadlift') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, main_lift)
      values (md5(workout_id::text || '-1')::uuid, workout_id, exercise_id, 1, 4, '4', '82%', 180, 'deadlift')
      on conflict (id) do update set sets = excluded.sets, reps = excluded.reps, target_load = excluded.target_load, main_lift = excluded.main_lift;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Romanian Deadlift') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-2')::uuid, workout_id, exercise_id, 2, 3, '6', '', 90)
      on conflict (id) do nothing;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Pull Up') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-3')::uuid, workout_id, exercise_id, 3, 3, '6', '', 90)
      on conflict (id) do nothing;
    end if;
    workout_id := md5(meet_program_id::text || '-w7-d4')::uuid;
    insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
    values (workout_id, meet_program_id, phase_id, 7, 4, 5, 'Bench volume', 'Week 7 · 82%', 70, 'Main lift uses the week percentage of the current 1RM. Warm up before the working sets.')
    on conflict (id) do update set weekday = excluded.weekday, focus = excluded.focus, instruction = excluded.instruction;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Pause Bench Press') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, main_lift)
      values (md5(workout_id::text || '-1')::uuid, workout_id, exercise_id, 1, 4, '4', '82%', 180, 'bench')
      on conflict (id) do update set sets = excluded.sets, reps = excluded.reps, target_load = excluded.target_load, main_lift = excluded.main_lift;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Overhead Press') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-2')::uuid, workout_id, exercise_id, 2, 3, '6', '', 90)
      on conflict (id) do nothing;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Reverse Grip Barbell Row') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-3')::uuid, workout_id, exercise_id, 3, 3, '8', '', 90)
      on conflict (id) do nothing;
    end if;
    workout_id := md5(meet_program_id::text || '-w8-d1')::uuid;
    insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
    values (workout_id, meet_program_id, phase_id, 8, 1, 1, 'Squat', 'Week 8 · 84%', 70, 'Main lift uses the week percentage of the current 1RM. Warm up before the working sets.')
    on conflict (id) do update set weekday = excluded.weekday, focus = excluded.focus, instruction = excluded.instruction;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Back Squat') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, main_lift)
      values (md5(workout_id::text || '-1')::uuid, workout_id, exercise_id, 1, 5, '3', '84%', 180, 'squat')
      on conflict (id) do update set sets = excluded.sets, reps = excluded.reps, target_load = excluded.target_load, main_lift = excluded.main_lift;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Pendlay Row') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-2')::uuid, workout_id, exercise_id, 2, 3, '8', '', 90)
      on conflict (id) do nothing;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Hip Thrust') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-3')::uuid, workout_id, exercise_id, 3, 3, '8', '', 90)
      on conflict (id) do nothing;
    end if;
    workout_id := md5(meet_program_id::text || '-w8-d2')::uuid;
    insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
    values (workout_id, meet_program_id, phase_id, 8, 2, 2, 'Bench', 'Week 8 · 84%', 70, 'Main lift uses the week percentage of the current 1RM. Warm up before the working sets.')
    on conflict (id) do update set weekday = excluded.weekday, focus = excluded.focus, instruction = excluded.instruction;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Bench Press') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, main_lift)
      values (md5(workout_id::text || '-1')::uuid, workout_id, exercise_id, 1, 5, '3', '84%', 180, 'bench')
      on conflict (id) do update set sets = excluded.sets, reps = excluded.reps, target_load = excluded.target_load, main_lift = excluded.main_lift;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Lat Pulldown Machine Wide Grip') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-2')::uuid, workout_id, exercise_id, 2, 3, '10', '', 90)
      on conflict (id) do nothing;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Cable Rope Face Pull') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-3')::uuid, workout_id, exercise_id, 3, 3, '12', '', 90)
      on conflict (id) do nothing;
    end if;
    workout_id := md5(meet_program_id::text || '-w8-d3')::uuid;
    insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
    values (workout_id, meet_program_id, phase_id, 8, 3, 4, 'Deadlift', 'Week 8 · 84%', 70, 'Main lift uses the week percentage of the current 1RM. Warm up before the working sets.')
    on conflict (id) do update set weekday = excluded.weekday, focus = excluded.focus, instruction = excluded.instruction;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Conventional Deadlift') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, main_lift)
      values (md5(workout_id::text || '-1')::uuid, workout_id, exercise_id, 1, 5, '3', '84%', 180, 'deadlift')
      on conflict (id) do update set sets = excluded.sets, reps = excluded.reps, target_load = excluded.target_load, main_lift = excluded.main_lift;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Romanian Deadlift') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-2')::uuid, workout_id, exercise_id, 2, 3, '6', '', 90)
      on conflict (id) do nothing;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Pull Up') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-3')::uuid, workout_id, exercise_id, 3, 3, '6', '', 90)
      on conflict (id) do nothing;
    end if;
    workout_id := md5(meet_program_id::text || '-w8-d4')::uuid;
    insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
    values (workout_id, meet_program_id, phase_id, 8, 4, 5, 'Bench volume', 'Week 8 · 84%', 70, 'Main lift uses the week percentage of the current 1RM. Warm up before the working sets.')
    on conflict (id) do update set weekday = excluded.weekday, focus = excluded.focus, instruction = excluded.instruction;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Pause Bench Press') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, main_lift)
      values (md5(workout_id::text || '-1')::uuid, workout_id, exercise_id, 1, 5, '3', '84%', 180, 'bench')
      on conflict (id) do update set sets = excluded.sets, reps = excluded.reps, target_load = excluded.target_load, main_lift = excluded.main_lift;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Overhead Press') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-2')::uuid, workout_id, exercise_id, 2, 3, '6', '', 90)
      on conflict (id) do nothing;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Reverse Grip Barbell Row') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-3')::uuid, workout_id, exercise_id, 3, 3, '8', '', 90)
      on conflict (id) do nothing;
    end if;
    workout_id := md5(meet_program_id::text || '-w9-d1')::uuid;
    insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
    values (workout_id, meet_program_id, phase_id, 9, 1, 1, 'Squat', 'Week 9 · 87%', 70, 'Main lift uses the week percentage of the current 1RM. Warm up before the working sets.')
    on conflict (id) do update set weekday = excluded.weekday, focus = excluded.focus, instruction = excluded.instruction;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Back Squat') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, main_lift)
      values (md5(workout_id::text || '-1')::uuid, workout_id, exercise_id, 1, 4, '3', '87%', 180, 'squat')
      on conflict (id) do update set sets = excluded.sets, reps = excluded.reps, target_load = excluded.target_load, main_lift = excluded.main_lift;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Pendlay Row') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-2')::uuid, workout_id, exercise_id, 2, 3, '8', '', 90)
      on conflict (id) do nothing;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Hip Thrust') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-3')::uuid, workout_id, exercise_id, 3, 3, '8', '', 90)
      on conflict (id) do nothing;
    end if;
    workout_id := md5(meet_program_id::text || '-w9-d2')::uuid;
    insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
    values (workout_id, meet_program_id, phase_id, 9, 2, 2, 'Bench', 'Week 9 · 87%', 70, 'Main lift uses the week percentage of the current 1RM. Warm up before the working sets.')
    on conflict (id) do update set weekday = excluded.weekday, focus = excluded.focus, instruction = excluded.instruction;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Bench Press') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, main_lift)
      values (md5(workout_id::text || '-1')::uuid, workout_id, exercise_id, 1, 4, '3', '87%', 180, 'bench')
      on conflict (id) do update set sets = excluded.sets, reps = excluded.reps, target_load = excluded.target_load, main_lift = excluded.main_lift;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Lat Pulldown Machine Wide Grip') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-2')::uuid, workout_id, exercise_id, 2, 3, '10', '', 90)
      on conflict (id) do nothing;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Cable Rope Face Pull') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-3')::uuid, workout_id, exercise_id, 3, 3, '12', '', 90)
      on conflict (id) do nothing;
    end if;
    workout_id := md5(meet_program_id::text || '-w9-d3')::uuid;
    insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
    values (workout_id, meet_program_id, phase_id, 9, 3, 4, 'Deadlift', 'Week 9 · 87%', 70, 'Main lift uses the week percentage of the current 1RM. Warm up before the working sets.')
    on conflict (id) do update set weekday = excluded.weekday, focus = excluded.focus, instruction = excluded.instruction;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Conventional Deadlift') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, main_lift)
      values (md5(workout_id::text || '-1')::uuid, workout_id, exercise_id, 1, 4, '3', '87%', 180, 'deadlift')
      on conflict (id) do update set sets = excluded.sets, reps = excluded.reps, target_load = excluded.target_load, main_lift = excluded.main_lift;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Romanian Deadlift') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-2')::uuid, workout_id, exercise_id, 2, 3, '6', '', 90)
      on conflict (id) do nothing;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Pull Up') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-3')::uuid, workout_id, exercise_id, 3, 3, '6', '', 90)
      on conflict (id) do nothing;
    end if;
    workout_id := md5(meet_program_id::text || '-w9-d4')::uuid;
    insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
    values (workout_id, meet_program_id, phase_id, 9, 4, 5, 'Bench volume', 'Week 9 · 87%', 70, 'Main lift uses the week percentage of the current 1RM. Warm up before the working sets.')
    on conflict (id) do update set weekday = excluded.weekday, focus = excluded.focus, instruction = excluded.instruction;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Pause Bench Press') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, main_lift)
      values (md5(workout_id::text || '-1')::uuid, workout_id, exercise_id, 1, 4, '3', '87%', 180, 'bench')
      on conflict (id) do update set sets = excluded.sets, reps = excluded.reps, target_load = excluded.target_load, main_lift = excluded.main_lift;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Overhead Press') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-2')::uuid, workout_id, exercise_id, 2, 3, '6', '', 90)
      on conflict (id) do nothing;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Reverse Grip Barbell Row') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-3')::uuid, workout_id, exercise_id, 3, 3, '8', '', 90)
      on conflict (id) do nothing;
    end if;
    workout_id := md5(meet_program_id::text || '-w10-d1')::uuid;
    insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
    values (workout_id, meet_program_id, phase_id, 10, 1, 1, 'Squat', 'Week 10 · 90%', 70, 'Main lift uses the week percentage of the current 1RM. Warm up before the working sets.')
    on conflict (id) do update set weekday = excluded.weekday, focus = excluded.focus, instruction = excluded.instruction;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Back Squat') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, main_lift)
      values (md5(workout_id::text || '-1')::uuid, workout_id, exercise_id, 1, 4, '2', '90%', 180, 'squat')
      on conflict (id) do update set sets = excluded.sets, reps = excluded.reps, target_load = excluded.target_load, main_lift = excluded.main_lift;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Pendlay Row') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-2')::uuid, workout_id, exercise_id, 2, 3, '8', '', 90)
      on conflict (id) do nothing;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Hip Thrust') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-3')::uuid, workout_id, exercise_id, 3, 3, '8', '', 90)
      on conflict (id) do nothing;
    end if;
    workout_id := md5(meet_program_id::text || '-w10-d2')::uuid;
    insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
    values (workout_id, meet_program_id, phase_id, 10, 2, 2, 'Bench', 'Week 10 · 90%', 70, 'Main lift uses the week percentage of the current 1RM. Warm up before the working sets.')
    on conflict (id) do update set weekday = excluded.weekday, focus = excluded.focus, instruction = excluded.instruction;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Bench Press') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, main_lift)
      values (md5(workout_id::text || '-1')::uuid, workout_id, exercise_id, 1, 4, '2', '90%', 180, 'bench')
      on conflict (id) do update set sets = excluded.sets, reps = excluded.reps, target_load = excluded.target_load, main_lift = excluded.main_lift;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Lat Pulldown Machine Wide Grip') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-2')::uuid, workout_id, exercise_id, 2, 3, '10', '', 90)
      on conflict (id) do nothing;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Cable Rope Face Pull') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-3')::uuid, workout_id, exercise_id, 3, 3, '12', '', 90)
      on conflict (id) do nothing;
    end if;
    workout_id := md5(meet_program_id::text || '-w10-d3')::uuid;
    insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
    values (workout_id, meet_program_id, phase_id, 10, 3, 4, 'Deadlift', 'Week 10 · 90%', 70, 'Main lift uses the week percentage of the current 1RM. Warm up before the working sets.')
    on conflict (id) do update set weekday = excluded.weekday, focus = excluded.focus, instruction = excluded.instruction;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Conventional Deadlift') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, main_lift)
      values (md5(workout_id::text || '-1')::uuid, workout_id, exercise_id, 1, 4, '2', '90%', 180, 'deadlift')
      on conflict (id) do update set sets = excluded.sets, reps = excluded.reps, target_load = excluded.target_load, main_lift = excluded.main_lift;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Romanian Deadlift') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-2')::uuid, workout_id, exercise_id, 2, 3, '6', '', 90)
      on conflict (id) do nothing;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Pull Up') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-3')::uuid, workout_id, exercise_id, 3, 3, '6', '', 90)
      on conflict (id) do nothing;
    end if;
    workout_id := md5(meet_program_id::text || '-w10-d4')::uuid;
    insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
    values (workout_id, meet_program_id, phase_id, 10, 4, 5, 'Bench volume', 'Week 10 · 90%', 70, 'Main lift uses the week percentage of the current 1RM. Warm up before the working sets.')
    on conflict (id) do update set weekday = excluded.weekday, focus = excluded.focus, instruction = excluded.instruction;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Pause Bench Press') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, main_lift)
      values (md5(workout_id::text || '-1')::uuid, workout_id, exercise_id, 1, 4, '2', '90%', 180, 'bench')
      on conflict (id) do update set sets = excluded.sets, reps = excluded.reps, target_load = excluded.target_load, main_lift = excluded.main_lift;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Overhead Press') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-2')::uuid, workout_id, exercise_id, 2, 3, '6', '', 90)
      on conflict (id) do nothing;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Reverse Grip Barbell Row') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-3')::uuid, workout_id, exercise_id, 3, 3, '8', '', 90)
      on conflict (id) do nothing;
    end if;
    workout_id := md5(meet_program_id::text || '-w11-d1')::uuid;
    insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
    values (workout_id, meet_program_id, phase_id, 11, 1, 1, 'Squat', 'Week 11 · 92%', 70, 'Main lift uses the week percentage of the current 1RM. Warm up before the working sets.')
    on conflict (id) do update set weekday = excluded.weekday, focus = excluded.focus, instruction = excluded.instruction;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Back Squat') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, main_lift)
      values (md5(workout_id::text || '-1')::uuid, workout_id, exercise_id, 1, 3, '2', '92%', 180, 'squat')
      on conflict (id) do update set sets = excluded.sets, reps = excluded.reps, target_load = excluded.target_load, main_lift = excluded.main_lift;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Pendlay Row') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-2')::uuid, workout_id, exercise_id, 2, 3, '8', '', 90)
      on conflict (id) do nothing;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Hip Thrust') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-3')::uuid, workout_id, exercise_id, 3, 3, '8', '', 90)
      on conflict (id) do nothing;
    end if;
    workout_id := md5(meet_program_id::text || '-w11-d2')::uuid;
    insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
    values (workout_id, meet_program_id, phase_id, 11, 2, 2, 'Bench', 'Week 11 · 92%', 70, 'Main lift uses the week percentage of the current 1RM. Warm up before the working sets.')
    on conflict (id) do update set weekday = excluded.weekday, focus = excluded.focus, instruction = excluded.instruction;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Bench Press') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, main_lift)
      values (md5(workout_id::text || '-1')::uuid, workout_id, exercise_id, 1, 3, '2', '92%', 180, 'bench')
      on conflict (id) do update set sets = excluded.sets, reps = excluded.reps, target_load = excluded.target_load, main_lift = excluded.main_lift;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Lat Pulldown Machine Wide Grip') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-2')::uuid, workout_id, exercise_id, 2, 3, '10', '', 90)
      on conflict (id) do nothing;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Cable Rope Face Pull') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-3')::uuid, workout_id, exercise_id, 3, 3, '12', '', 90)
      on conflict (id) do nothing;
    end if;
    workout_id := md5(meet_program_id::text || '-w11-d3')::uuid;
    insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
    values (workout_id, meet_program_id, phase_id, 11, 3, 4, 'Deadlift', 'Week 11 · 92%', 70, 'Main lift uses the week percentage of the current 1RM. Warm up before the working sets.')
    on conflict (id) do update set weekday = excluded.weekday, focus = excluded.focus, instruction = excluded.instruction;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Conventional Deadlift') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, main_lift)
      values (md5(workout_id::text || '-1')::uuid, workout_id, exercise_id, 1, 3, '2', '92%', 180, 'deadlift')
      on conflict (id) do update set sets = excluded.sets, reps = excluded.reps, target_load = excluded.target_load, main_lift = excluded.main_lift;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Romanian Deadlift') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-2')::uuid, workout_id, exercise_id, 2, 3, '6', '', 90)
      on conflict (id) do nothing;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Pull Up') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-3')::uuid, workout_id, exercise_id, 3, 3, '6', '', 90)
      on conflict (id) do nothing;
    end if;
    workout_id := md5(meet_program_id::text || '-w11-d4')::uuid;
    insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
    values (workout_id, meet_program_id, phase_id, 11, 4, 5, 'Bench volume', 'Week 11 · 92%', 70, 'Main lift uses the week percentage of the current 1RM. Warm up before the working sets.')
    on conflict (id) do update set weekday = excluded.weekday, focus = excluded.focus, instruction = excluded.instruction;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Pause Bench Press') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, main_lift)
      values (md5(workout_id::text || '-1')::uuid, workout_id, exercise_id, 1, 3, '2', '92%', 180, 'bench')
      on conflict (id) do update set sets = excluded.sets, reps = excluded.reps, target_load = excluded.target_load, main_lift = excluded.main_lift;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Overhead Press') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-2')::uuid, workout_id, exercise_id, 2, 3, '6', '', 90)
      on conflict (id) do nothing;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Reverse Grip Barbell Row') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-3')::uuid, workout_id, exercise_id, 3, 3, '8', '', 90)
      on conflict (id) do nothing;
    end if;
    workout_id := md5(meet_program_id::text || '-w12-d1')::uuid;
    insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
    values (workout_id, meet_program_id, phase_id, 12, 1, 1, 'Squat', 'Week 12 · 80%', 70, 'Main lift uses the week percentage of the current 1RM. Warm up before the working sets.')
    on conflict (id) do update set weekday = excluded.weekday, focus = excluded.focus, instruction = excluded.instruction;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Back Squat') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, main_lift)
      values (md5(workout_id::text || '-1')::uuid, workout_id, exercise_id, 1, 3, '2', '80%', 180, 'squat')
      on conflict (id) do update set sets = excluded.sets, reps = excluded.reps, target_load = excluded.target_load, main_lift = excluded.main_lift;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Pendlay Row') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-2')::uuid, workout_id, exercise_id, 2, 3, '8', '', 90)
      on conflict (id) do nothing;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Hip Thrust') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-3')::uuid, workout_id, exercise_id, 3, 3, '8', '', 90)
      on conflict (id) do nothing;
    end if;
    workout_id := md5(meet_program_id::text || '-w12-d2')::uuid;
    insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
    values (workout_id, meet_program_id, phase_id, 12, 2, 2, 'Bench', 'Week 12 · 80%', 70, 'Main lift uses the week percentage of the current 1RM. Warm up before the working sets.')
    on conflict (id) do update set weekday = excluded.weekday, focus = excluded.focus, instruction = excluded.instruction;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Bench Press') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, main_lift)
      values (md5(workout_id::text || '-1')::uuid, workout_id, exercise_id, 1, 3, '2', '80%', 180, 'bench')
      on conflict (id) do update set sets = excluded.sets, reps = excluded.reps, target_load = excluded.target_load, main_lift = excluded.main_lift;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Lat Pulldown Machine Wide Grip') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-2')::uuid, workout_id, exercise_id, 2, 3, '10', '', 90)
      on conflict (id) do nothing;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Cable Rope Face Pull') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-3')::uuid, workout_id, exercise_id, 3, 3, '12', '', 90)
      on conflict (id) do nothing;
    end if;
    workout_id := md5(meet_program_id::text || '-w12-d3')::uuid;
    insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
    values (workout_id, meet_program_id, phase_id, 12, 3, 4, 'Deadlift', 'Week 12 · 80%', 70, 'Main lift uses the week percentage of the current 1RM. Warm up before the working sets.')
    on conflict (id) do update set weekday = excluded.weekday, focus = excluded.focus, instruction = excluded.instruction;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Conventional Deadlift') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, main_lift)
      values (md5(workout_id::text || '-1')::uuid, workout_id, exercise_id, 1, 3, '2', '80%', 180, 'deadlift')
      on conflict (id) do update set sets = excluded.sets, reps = excluded.reps, target_load = excluded.target_load, main_lift = excluded.main_lift;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Romanian Deadlift') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-2')::uuid, workout_id, exercise_id, 2, 3, '6', '', 90)
      on conflict (id) do nothing;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Pull Up') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-3')::uuid, workout_id, exercise_id, 3, 3, '6', '', 90)
      on conflict (id) do nothing;
    end if;
    workout_id := md5(meet_program_id::text || '-w12-d4')::uuid;
    insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
    values (workout_id, meet_program_id, phase_id, 12, 4, 5, 'Bench volume', 'Week 12 · 80%', 70, 'Main lift uses the week percentage of the current 1RM. Warm up before the working sets.')
    on conflict (id) do update set weekday = excluded.weekday, focus = excluded.focus, instruction = excluded.instruction;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Pause Bench Press') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, main_lift)
      values (md5(workout_id::text || '-1')::uuid, workout_id, exercise_id, 1, 3, '2', '80%', 180, 'bench')
      on conflict (id) do update set sets = excluded.sets, reps = excluded.reps, target_load = excluded.target_load, main_lift = excluded.main_lift;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Overhead Press') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-2')::uuid, workout_id, exercise_id, 2, 3, '6', '', 90)
      on conflict (id) do nothing;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Reverse Grip Barbell Row') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds)
      values (md5(workout_id::text || '-3')::uuid, workout_id, exercise_id, 3, 3, '8', '', 90)
      on conflict (id) do nothing;
    end if;
    workout_id := md5(meet_program_id::text || '-w13-d1')::uuid;
    insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
    values (workout_id, meet_program_id, phase_id, 13, 1, 3, 'Primer', 'Competition week · light primer', 40, 'Keep this session easy. Save the heavy attempts for meet day.')
    on conflict (id) do nothing;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Back Squat') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, main_lift)
      values (md5(workout_id::text || '-1')::uuid, workout_id, exercise_id, 1, 2, '2', '70%', 120, 'squat')
      on conflict (id) do nothing;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Bench Press') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, main_lift)
      values (md5(workout_id::text || '-2')::uuid, workout_id, exercise_id, 2, 2, '2', '70%', 120, 'bench')
      on conflict (id) do nothing;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Conventional Deadlift') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, main_lift)
      values (md5(workout_id::text || '-3')::uuid, workout_id, exercise_id, 3, 2, '2', '70%', 120, 'deadlift')
      on conflict (id) do nothing;
    end if;
    workout_id := md5(meet_program_id::text || '-w13-d2')::uuid;
    insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
    values (workout_id, meet_program_id, phase_id, 13, 2, 6, 'Competition', 'Meet day', 120, 'Warm up, then take the suggested first, second, and third attempts.')
    on conflict (id) do nothing;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Back Squat') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, main_lift)
      values (md5(workout_id::text || '-1')::uuid, workout_id, exercise_id, 1, 3, '1', 'meet', 180, 'squat')
      on conflict (id) do nothing;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Barbell Bench Press') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, main_lift)
      values (md5(workout_id::text || '-2')::uuid, workout_id, exercise_id, 2, 3, '1', 'meet', 180, 'bench')
      on conflict (id) do nothing;
    end if;
    select id into exercise_id from exercises where scope = scope_name and lower(name) = lower('Conventional Deadlift') and video_url is not null and video_url <> '' order by id limit 1;
    if exercise_id is not null then
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, main_lift)
      values (md5(workout_id::text || '-3')::uuid, workout_id, exercise_id, 3, 3, '1', 'meet', 180, 'deadlift')
      on conflict (id) do nothing;
    end if;
  end loop;
end $$;
