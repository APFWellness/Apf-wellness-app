-- Add LaShara Davis Wellness build 5 without replacing Wellness build 4 or other client data.
do $$
declare
  client_row record;
  phase_id uuid;
  workout_id uuid;
  exercise_id uuid;
  week_no integer;
begin
  for client_row in
    select c.id as client_id, c.program_id, c.scope
    from clients c
    where c.trainerize_id = 17321414 and c.program_id is not null
  loop
    phase_id := md5('wellness-build-5-' || client_row.program_id::text)::uuid;
    insert into program_phases (id, program_id, name, phase_number, duration_weeks, sort_order, note, starts_on, ends_on)
    values (
      phase_id, client_row.program_id, 'Wellness build 5', 2, 6, 2,
      '28 Dec 2026 - 7 Feb 2027. 6-week Wellness hypertrophy phase (3 lower / 2 upper, no back-to-back lower days): Mon Lower 1 (Quad Sweep & Glutes), Tue Upper 1 (Back, Lats & Shoulders), Wed Lower 2 (Glute Roundness & Hamstrings), Thu Rest, Fri Upper 2 (Shoulders, Lats & Upper Back), Sat Lower 3 (Glute Focus, Quad Sweep & Hamstrings), Sun Rest. Weeks 1-2: ~2 RIR; Weeks 3-5: ~1 RIR (last set of isolations to failure); Week 6: deload (2 sets, ~3 RIR).',
      '2026-12-28', '2027-02-07'
    )
    on conflict (id) do update set
      name = excluded.name,
      duration_weeks = excluded.duration_weeks,
      note = excluded.note,
      starts_on = excluded.starts_on,
      ends_on = excluded.ends_on;

    update programs
    set days_per_week = 5, duration_weeks = 6, description = '25 Jul 2024 - 7 Feb 2027'
    where id = client_row.program_id;

    update clients
    set current_week = 1
    where id = client_row.client_id
      and (select current_phase_id from programs where id = client_row.program_id) is distinct from phase_id;

    update programs set current_phase_id = phase_id where id = client_row.program_id;

    insert into program_calendar (id, program_id, weekday, label, workout_name)
    values (md5('wb5-cal-' || client_row.program_id::text || '-1')::uuid, client_row.program_id, 1, 'Lower 1 - Quad Sweep & Glutes', 'Lower 1 - Quad Sweep & Glutes')
    on conflict (program_id, weekday) do update set label = excluded.label, workout_name = excluded.workout_name;
    insert into program_calendar (id, program_id, weekday, label, workout_name)
    values (md5('wb5-cal-' || client_row.program_id::text || '-2')::uuid, client_row.program_id, 2, 'Upper 1 - Back, Lats & Shoulders', 'Upper 1 - Back, Lats & Shoulders')
    on conflict (program_id, weekday) do update set label = excluded.label, workout_name = excluded.workout_name;
    insert into program_calendar (id, program_id, weekday, label, workout_name)
    values (md5('wb5-cal-' || client_row.program_id::text || '-3')::uuid, client_row.program_id, 3, 'Lower 2 - Glute Roundness & Hamstrings', 'Lower 2 - Glute Roundness & Hamstrings')
    on conflict (program_id, weekday) do update set label = excluded.label, workout_name = excluded.workout_name;
    insert into program_calendar (id, program_id, weekday, label, workout_name)
    values (md5('wb5-cal-' || client_row.program_id::text || '-4')::uuid, client_row.program_id, 4, 'Rest', null)
    on conflict (program_id, weekday) do update set label = excluded.label, workout_name = excluded.workout_name;
    insert into program_calendar (id, program_id, weekday, label, workout_name)
    values (md5('wb5-cal-' || client_row.program_id::text || '-5')::uuid, client_row.program_id, 5, 'Upper 2 - Shoulders, Lats & Upper Back', 'Upper 2 - Shoulders, Lats & Upper Back')
    on conflict (program_id, weekday) do update set label = excluded.label, workout_name = excluded.workout_name;
    insert into program_calendar (id, program_id, weekday, label, workout_name)
    values (md5('wb5-cal-' || client_row.program_id::text || '-6')::uuid, client_row.program_id, 6, 'Lower 3 - Glute Focus, Quad Sweep & Hamstrings', 'Lower 3 - Glute Focus, Quad Sweep & Hamstrings')
    on conflict (program_id, weekday) do update set label = excluded.label, workout_name = excluded.workout_name;
    insert into program_calendar (id, program_id, weekday, label, workout_name)
    values (md5('wb5-cal-' || client_row.program_id::text || '-7')::uuid, client_row.program_id, 7, 'Rest', null)
    on conflict (program_id, weekday) do update set label = excluded.label, workout_name = excluded.workout_name;

    for week_no in 1..6 loop
      workout_id := md5('wb5-' || client_row.program_id::text || '-' || week_no::text || '-Lower 1 - Quad Sweep & Glutes')::uuid;
      insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
      values (workout_id, client_row.program_id, phase_id, week_no, 1, 1, 'Lower 1 - Quad Sweep & Glutes', '49 min', 49, 'Focus: quad sweep (upright torso, feet low, full depth) & glutes. Rest 90–120 sec compounds, 60–75 sec isolation. Default 3-sec lowering.')
      on conflict (id) do update set phase_id = excluded.phase_id, week_number = excluded.week_number, day_number = excluded.day_number, weekday = excluded.weekday, name = excluded.name, focus = excluded.focus, est_duration_min = excluded.est_duration_min, instruction = excluded.instruction;
      select e.id into exercise_id from exercises e where e.scope = client_row.scope and lower(e.name) = lower('Hack Squat') order by (e.video_url is not null and e.video_url <> '') desc, e.id limit 1;
      if exercise_id is null then
        exercise_id := md5('wb5-ex-' || client_row.scope || '-Hack Squat')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (exercise_id, client_row.scope, 'Hack Squat', 'Full body', 'Bodyweight', '', null)
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, sets_label, rest_label)
      values (md5(workout_id::text || '-1')::uuid, workout_id, exercise_id, 1, false, 4, '8-10 (feet low, shoulder width, upright torso, full depth)', '', '', 120, '', '4', '120 sec')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
      select e.id into exercise_id from exercises e where e.scope = client_row.scope and lower(e.name) = lower('Quad Bias Leg Press') order by (e.video_url is not null and e.video_url <> '') desc, e.id limit 1;
      if exercise_id is null then
        exercise_id := md5('wb5-ex-' || client_row.scope || '-Quad Bias Leg Press')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (exercise_id, client_row.scope, 'Quad Bias Leg Press', 'Full body', 'Bodyweight', '', null)
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, sets_label, rest_label)
      values (md5(workout_id::text || '-2')::uuid, workout_id, exercise_id, 2, false, 3, '10-12 (feet low, deep knee bend, no hip tuck)', '', '', 90, '', '3', '90 sec')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
      select e.id into exercise_id from exercises e where e.scope = client_row.scope and lower(e.name) = lower('Machine Seated Leg Extension') order by (e.video_url is not null and e.video_url <> '') desc, e.id limit 1;
      if exercise_id is null then
        exercise_id := md5('wb5-ex-' || client_row.scope || '-Machine Seated Leg Extension')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (exercise_id, client_row.scope, 'Machine Seated Leg Extension', 'Full body', 'Bodyweight', '', null)
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, sets_label, rest_label)
      values (md5(workout_id::text || '-3')::uuid, workout_id, exercise_id, 3, false, 3, '12-15 (toes neutral, 1s squeeze at top, slow lower)', '', '', 90, '', '3', '90 sec')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
      select e.id into exercise_id from exercises e where e.scope = client_row.scope and lower(e.name) = lower('Barbell Hip Thrust') order by (e.video_url is not null and e.video_url <> '') desc, e.id limit 1;
      if exercise_id is null then
        exercise_id := md5('wb5-ex-' || client_row.scope || '-Barbell Hip Thrust')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (exercise_id, client_row.scope, 'Barbell Hip Thrust', 'Full body', 'Bodyweight', '', null)
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, sets_label, rest_label)
      values (md5(workout_id::text || '-4')::uuid, workout_id, exercise_id, 4, false, 3, '8-10 (ribs down, chin tucked, 1s squeeze at top)', '', '', 120, '', '3', '120 sec')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
      select e.id into exercise_id from exercises e where e.scope = client_row.scope and lower(e.name) = lower('Rear Foot Elevated Split Squat') order by (e.video_url is not null and e.video_url <> '') desc, e.id limit 1;
      if exercise_id is null then
        exercise_id := md5('wb5-ex-' || client_row.scope || '-Rear Foot Elevated Split Squat')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (exercise_id, client_row.scope, 'Rear Foot Elevated Split Squat', 'Full body', 'Bodyweight', '', null)
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, sets_label, rest_label)
      values (md5(workout_id::text || '-5')::uuid, workout_id, exercise_id, 5, false, 3, '8-10/leg (longer stance, slight forward lean for glutes)', '', '', 90, '', '3', '90 sec')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
      select e.id into exercise_id from exercises e where e.scope = client_row.scope and lower(e.name) = lower('Bridged Machine Seated Hip Abduction') order by (e.video_url is not null and e.video_url <> '') desc, e.id limit 1;
      if exercise_id is null then
        exercise_id := md5('wb5-ex-' || client_row.scope || '-Bridged Machine Seated Hip Abduction')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (exercise_id, client_row.scope, 'Bridged Machine Seated Hip Abduction', 'Full body', 'Bodyweight', '', null)
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, sets_label, rest_label)
      values (md5(workout_id::text || '-6')::uuid, workout_id, exercise_id, 6, false, 3, '15-20 (slight forward lean/bridge, pause open)', '', '', 60, '', '3', '60 sec')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, sets_label = excluded.sets_label, rest_label = excluded.rest_label;

      workout_id := md5('wb5-' || client_row.program_id::text || '-' || week_no::text || '-Upper 1 - Back, Lats & Shoulders')::uuid;
      insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
      values (workout_id, client_row.program_id, phase_id, week_no, 2, 2, 'Upper 1 - Back, Lats & Shoulders', '43 min', 43, '')
      on conflict (id) do update set phase_id = excluded.phase_id, week_number = excluded.week_number, day_number = excluded.day_number, weekday = excluded.weekday, name = excluded.name, focus = excluded.focus, est_duration_min = excluded.est_duration_min, instruction = excluded.instruction;
      select e.id into exercise_id from exercises e where e.scope = client_row.scope and lower(e.name) = lower('Lat Pulldown Machine Wide Grip') order by (e.video_url is not null and e.video_url <> '') desc, e.id limit 1;
      if exercise_id is null then
        exercise_id := md5('wb5-ex-' || client_row.scope || '-Lat Pulldown Machine Wide Grip')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (exercise_id, client_row.scope, 'Lat Pulldown Machine Wide Grip', 'Full body', 'Bodyweight', '', null)
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, sets_label, rest_label)
      values (md5(workout_id::text || '-1')::uuid, workout_id, exercise_id, 1, false, 4, '8-12 (drive elbows to hips, full stretch, no shrug)', '', '', 90, '', '4', '90 sec')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
      select e.id into exercise_id from exercises e where e.scope = client_row.scope and lower(e.name) = lower('Helms Row') order by (e.video_url is not null and e.video_url <> '') desc, e.id limit 1;
      if exercise_id is null then
        exercise_id := md5('wb5-ex-' || client_row.scope || '-Helms Row')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (exercise_id, client_row.scope, 'Helms Row', 'Full body', 'Bodyweight', '', null)
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, sets_label, rest_label)
      values (md5(workout_id::text || '-2')::uuid, workout_id, exercise_id, 2, false, 3, '8-12 (chest supported, elbows 45 deg, squeeze mid-back)', '', '', 90, '', '3', '90 sec')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
      select e.id into exercise_id from exercises e where e.scope = client_row.scope and lower(e.name) = lower('Neutral Grip Lat Pull Down') order by (e.video_url is not null and e.video_url <> '') desc, e.id limit 1;
      if exercise_id is null then
        exercise_id := md5('wb5-ex-' || client_row.scope || '-Neutral Grip Lat Pull Down')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (exercise_id, client_row.scope, 'Neutral Grip Lat Pull Down', 'Full body', 'Bodyweight', '', null)
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, sets_label, rest_label)
      values (md5(workout_id::text || '-3')::uuid, workout_id, exercise_id, 3, false, 3, '10-12 (elbows to sides, full lat stretch at top)', '', '', 90, '', '3', '90 sec')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
      select e.id into exercise_id from exercises e where e.scope = client_row.scope and lower(e.name) = lower('Rope Straight Arm Pulldowns') order by (e.video_url is not null and e.video_url <> '') desc, e.id limit 1;
      if exercise_id is null then
        exercise_id := md5('wb5-ex-' || client_row.scope || '-Rope Straight Arm Pulldowns')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (exercise_id, client_row.scope, 'Rope Straight Arm Pulldowns', 'Full body', 'Bodyweight', '', null)
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, sets_label, rest_label)
      values (md5(workout_id::text || '-4')::uuid, workout_id, exercise_id, 4, false, 3, '12-15 (soft elbows, sweep to thighs)', '', '', 75, '', '3', '75 sec')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
      select e.id into exercise_id from exercises e where e.scope = client_row.scope and lower(e.name) = lower('Single Arm Cable Lateral Raise') order by (e.video_url is not null and e.video_url <> '') desc, e.id limit 1;
      if exercise_id is null then
        exercise_id := md5('wb5-ex-' || client_row.scope || '-Single Arm Cable Lateral Raise')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (exercise_id, client_row.scope, 'Single Arm Cable Lateral Raise', 'Full body', 'Bodyweight', '', null)
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, sets_label, rest_label)
      values (md5(workout_id::text || '-5')::uuid, workout_id, exercise_id, 5, false, 3, '12-15/arm (lead with elbow, stop at shoulder height)', '', '', 60, '', '3', '60 sec')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
      select e.id into exercise_id from exercises e where e.scope = client_row.scope and lower(e.name) = lower('DB Rear Delt Fly') order by (e.video_url is not null and e.video_url <> '') desc, e.id limit 1;
      if exercise_id is null then
        exercise_id := md5('wb5-ex-' || client_row.scope || '-DB Rear Delt Fly')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (exercise_id, client_row.scope, 'DB Rear Delt Fly', 'Full body', 'Bodyweight', '', null)
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, sets_label, rest_label)
      values (md5(workout_id::text || '-6')::uuid, workout_id, exercise_id, 6, false, 3, '12-15 (chest supported if possible, no traps)', '', '', 60, '', '3', '60 sec')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, sets_label = excluded.sets_label, rest_label = excluded.rest_label;

      workout_id := md5('wb5-' || client_row.program_id::text || '-' || week_no::text || '-Lower 2 - Glute Roundness & Hamstrings')::uuid;
      insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
      values (workout_id, client_row.program_id, phase_id, week_no, 3, 3, 'Lower 2 - Glute Roundness & Hamstrings', '48 min', 48, '')
      on conflict (id) do update set phase_id = excluded.phase_id, week_number = excluded.week_number, day_number = excluded.day_number, weekday = excluded.weekday, name = excluded.name, focus = excluded.focus, est_duration_min = excluded.est_duration_min, instruction = excluded.instruction;
      select e.id into exercise_id from exercises e where e.scope = client_row.scope and lower(e.name) = lower('Standing Hip Thrust') order by (e.video_url is not null and e.video_url <> '') desc, e.id limit 1;
      if exercise_id is null then
        exercise_id := md5('wb5-ex-' || client_row.scope || '-Standing Hip Thrust')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (exercise_id, client_row.scope, 'Standing Hip Thrust', 'Full body', 'Bodyweight', '', null)
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, sets_label, rest_label)
      values (md5(workout_id::text || '-1')::uuid, workout_id, exercise_id, 1, false, 4, '8-10 (full extension, 1-2s squeeze, ribs down)', '', '', 120, '', '4', '120 sec')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
      select e.id into exercise_id from exercises e where e.scope = client_row.scope and lower(e.name) = lower('Glute Bias Leg Press') order by (e.video_url is not null and e.video_url <> '') desc, e.id limit 1;
      if exercise_id is null then
        exercise_id := md5('wb5-ex-' || client_row.scope || '-Glute Bias Leg Press')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (exercise_id, client_row.scope, 'Glute Bias Leg Press', 'Full body', 'Bodyweight', '', null)
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, sets_label, rest_label)
      values (md5(workout_id::text || '-2')::uuid, workout_id, exercise_id, 2, false, 3, '10-12 (feet high & wider, deep controlled lower)', '', '', 120, '', '3', '120 sec')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
      select e.id into exercise_id from exercises e where e.scope = client_row.scope and lower(e.name) = lower('Single Leg Cable Romanian Deadlift') order by (e.video_url is not null and e.video_url <> '') desc, e.id limit 1;
      if exercise_id is null then
        exercise_id := md5('wb5-ex-' || client_row.scope || '-Single Leg Cable Romanian Deadlift')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (exercise_id, client_row.scope, 'Single Leg Cable Romanian Deadlift', 'Full body', 'Bodyweight', '', null)
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, sets_label, rest_label)
      values (md5(workout_id::text || '-3')::uuid, workout_id, exercise_id, 3, false, 3, '10-12/leg (soft knee, hips back, flat back, full ham stretch)', '', '', 90, '', '3', '90 sec')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
      select e.id into exercise_id from exercises e where e.scope = client_row.scope and lower(e.name) = lower('Machine Seated Leg Curl') order by (e.video_url is not null and e.video_url <> '') desc, e.id limit 1;
      if exercise_id is null then
        exercise_id := md5('wb5-ex-' || client_row.scope || '-Machine Seated Leg Curl')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (exercise_id, client_row.scope, 'Machine Seated Leg Curl', 'Full body', 'Bodyweight', '', null)
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, sets_label, rest_label)
      values (md5(workout_id::text || '-4')::uuid, workout_id, exercise_id, 4, false, 3, '10-12 (hips down, slow return)', '', '', 90, '', '3', '90 sec')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
      select e.id into exercise_id from exercises e where e.scope = client_row.scope and lower(e.name) = lower('Cable Glute Kickback') order by (e.video_url is not null and e.video_url <> '') desc, e.id limit 1;
      if exercise_id is null then
        exercise_id := md5('wb5-ex-' || client_row.scope || '-Cable Glute Kickback')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (exercise_id, client_row.scope, 'Cable Glute Kickback', 'Full body', 'Bodyweight', '', null)
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, sets_label, rest_label)
      values (md5(workout_id::text || '-5')::uuid, workout_id, exercise_id, 5, false, 3, '12-15/leg (slight forward lean, back & slightly out, no low-back arch)', '', '', 75, '', '3', '75 sec')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
      select e.id into exercise_id from exercises e where e.scope = client_row.scope and lower(e.name) = lower('Lateral Kickout on Glute Kickback Machine') order by (e.video_url is not null and e.video_url <> '') desc, e.id limit 1;
      if exercise_id is null then
        exercise_id := md5('wb5-ex-' || client_row.scope || '-Lateral Kickout on Glute Kickback Machine')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (exercise_id, client_row.scope, 'Lateral Kickout on Glute Kickback Machine', 'Full body', 'Bodyweight', '', null)
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, sets_label, rest_label)
      values (md5(workout_id::text || '-6')::uuid, workout_id, exercise_id, 6, false, 3, '15-20/leg (move out to side for upper glute)', '', '', 60, '', '3', '60 sec')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, sets_label = excluded.sets_label, rest_label = excluded.rest_label;

      workout_id := md5('wb5-' || client_row.program_id::text || '-' || week_no::text || '-Upper 2 - Shoulders, Lats & Upper Back')::uuid;
      insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
      values (workout_id, client_row.program_id, phase_id, week_no, 4, 5, 'Upper 2 - Shoulders, Lats & Upper Back', '42 min', 42, '')
      on conflict (id) do update set phase_id = excluded.phase_id, week_number = excluded.week_number, day_number = excluded.day_number, weekday = excluded.weekday, name = excluded.name, focus = excluded.focus, est_duration_min = excluded.est_duration_min, instruction = excluded.instruction;
      select e.id into exercise_id from exercises e where e.scope = client_row.scope and lower(e.name) = lower('Dumbbell Seated Shoulder Press') order by (e.video_url is not null and e.video_url <> '') desc, e.id limit 1;
      if exercise_id is null then
        exercise_id := md5('wb5-ex-' || client_row.scope || '-Dumbbell Seated Shoulder Press')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (exercise_id, client_row.scope, 'Dumbbell Seated Shoulder Press', 'Full body', 'Bodyweight', '', null)
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, sets_label, rest_label)
      values (md5(workout_id::text || '-1')::uuid, workout_id, exercise_id, 1, false, 3, '8-10 (seated, moderate load, stop short of shrug)', '', '', 90, '', '3', '90 sec')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
      select e.id into exercise_id from exercises e where e.scope = client_row.scope and lower(e.name) = lower('Lat Pull Down') order by (e.video_url is not null and e.video_url <> '') desc, e.id limit 1;
      if exercise_id is null then
        exercise_id := md5('wb5-ex-' || client_row.scope || '-Lat Pull Down')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (exercise_id, client_row.scope, 'Lat Pull Down', 'Full body', 'Bodyweight', '', null)
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, sets_label, rest_label)
      values (md5(workout_id::text || '-2')::uuid, workout_id, exercise_id, 2, false, 3, '8-12 (shoulder-width or wide, elbows down, full stretch)', '', '', 90, '', '3', '90 sec')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
      select e.id into exercise_id from exercises e where e.scope = client_row.scope and lower(e.name) = lower('One Arm Dead Stop Row') order by (e.video_url is not null and e.video_url <> '') desc, e.id limit 1;
      if exercise_id is null then
        exercise_id := md5('wb5-ex-' || client_row.scope || '-One Arm Dead Stop Row')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (exercise_id, client_row.scope, 'One Arm Dead Stop Row', 'Full body', 'Bodyweight', '', null)
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, sets_label, rest_label)
      values (md5(workout_id::text || '-3')::uuid, workout_id, exercise_id, 3, false, 3, '10-12/arm (elbow to hip for lats, pause on bench/floor, no torso twist)', '', '', 90, '', '3', '90 sec')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
      select e.id into exercise_id from exercises e where e.scope = client_row.scope and lower(e.name) = lower('Leaning Lateral Raise') order by (e.video_url is not null and e.video_url <> '') desc, e.id limit 1;
      if exercise_id is null then
        exercise_id := md5('wb5-ex-' || client_row.scope || '-Leaning Lateral Raise')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (exercise_id, client_row.scope, 'Leaning Lateral Raise', 'Full body', 'Bodyweight', '', null)
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, sets_label, rest_label)
      values (md5(workout_id::text || '-4')::uuid, workout_id, exercise_id, 4, false, 4, '12-15 (hold support, lean away for stretched side delt, lead with elbow)', '', '', 60, '', '4', '60 sec')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
      select e.id into exercise_id from exercises e where e.scope = client_row.scope and lower(e.name) = lower('Cross Cable Rear Delt Fly') order by (e.video_url is not null and e.video_url <> '') desc, e.id limit 1;
      if exercise_id is null then
        exercise_id := md5('wb5-ex-' || client_row.scope || '-Cross Cable Rear Delt Fly')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (exercise_id, client_row.scope, 'Cross Cable Rear Delt Fly', 'Full body', 'Bodyweight', '', null)
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, sets_label, rest_label)
      values (md5(workout_id::text || '-5')::uuid, workout_id, exercise_id, 5, false, 3, '12-15 (cables at shoulder height, light weight, sweep out & back)', '', '', 60, '', '3', '60 sec')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
      select e.id into exercise_id from exercises e where e.scope = client_row.scope and lower(e.name) = lower('Low to High Face Pull') order by (e.video_url is not null and e.video_url <> '') desc, e.id limit 1;
      if exercise_id is null then
        exercise_id := md5('wb5-ex-' || client_row.scope || '-Low to High Face Pull')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (exercise_id, client_row.scope, 'Low to High Face Pull', 'Full body', 'Bodyweight', '', null)
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, sets_label, rest_label)
      values (md5(workout_id::text || '-6')::uuid, workout_id, exercise_id, 6, false, 3, '12-15 (pull to eye level, elbows high, rotate hands back, quiet traps)', '', '', 60, '', '3', '60 sec')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, sets_label = excluded.sets_label, rest_label = excluded.rest_label;

      workout_id := md5('wb5-' || client_row.program_id::text || '-' || week_no::text || '-Lower 3 - Glute Focus, Quad Sweep & Hamstrings')::uuid;
      insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
      values (workout_id, client_row.program_id, phase_id, week_no, 5, 6, 'Lower 3 - Glute Focus, Quad Sweep & Hamstrings', '45 min', 45, '')
      on conflict (id) do update set phase_id = excluded.phase_id, week_number = excluded.week_number, day_number = excluded.day_number, weekday = excluded.weekday, name = excluded.name, focus = excluded.focus, est_duration_min = excluded.est_duration_min, instruction = excluded.instruction;
      select e.id into exercise_id from exercises e where e.scope = client_row.scope and lower(e.name) = lower('Heel Elevated Goblet Squat') order by (e.video_url is not null and e.video_url <> '') desc, e.id limit 1;
      if exercise_id is null then
        exercise_id := md5('wb5-ex-' || client_row.scope || '-Heel Elevated Goblet Squat')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (exercise_id, client_row.scope, 'Heel Elevated Goblet Squat', 'Full body', 'Bodyweight', '', null)
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, sets_label, rest_label)
      values (md5(workout_id::text || '-1')::uuid, workout_id, exercise_id, 1, false, 3, '10-12 (heels elevated, upright torso, knees forward, full depth — swap to Hack Squat w/ heels elevated if too light)', '', '', 120, '', '3', '120 sec')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
      select e.id into exercise_id from exercises e where e.scope = client_row.scope and lower(e.name) = lower('Machine Seated Leg Extension') order by (e.video_url is not null and e.video_url <> '') desc, e.id limit 1;
      if exercise_id is null then
        exercise_id := md5('wb5-ex-' || client_row.scope || '-Machine Seated Leg Extension')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (exercise_id, client_row.scope, 'Machine Seated Leg Extension', 'Full body', 'Bodyweight', '', null)
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, sets_label, rest_label)
      values (md5(workout_id::text || '-2')::uuid, workout_id, exercise_id, 2, false, 3, '12-15 (1s pause at top; optional lengthened partials on last set)', '', '', 90, '', '3', '90 sec')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
      select e.id into exercise_id from exercises e where e.scope = client_row.scope and lower(e.name) = lower('45 Degree Hyperextension') order by (e.video_url is not null and e.video_url <> '') desc, e.id limit 1;
      if exercise_id is null then
        exercise_id := md5('wb5-ex-' || client_row.scope || '-45 Degree Hyperextension')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (exercise_id, client_row.scope, '45 Degree Hyperextension', 'Full body', 'Bodyweight', '', null)
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, sets_label, rest_label)
      values (md5(workout_id::text || '-3')::uuid, workout_id, exercise_id, 3, false, 3, '10-12 (slightly rounded upper back, drive with glutes, stop at straight line)', '', '', 90, '', '3', '90 sec')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
      select e.id into exercise_id from exercises e where e.scope = client_row.scope and lower(e.name) = lower('Machine Seated Leg Curl') order by (e.video_url is not null and e.video_url <> '') desc, e.id limit 1;
      if exercise_id is null then
        exercise_id := md5('wb5-ex-' || client_row.scope || '-Machine Seated Leg Curl')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (exercise_id, client_row.scope, 'Machine Seated Leg Curl', 'Full body', 'Bodyweight', '', null)
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, sets_label, rest_label)
      values (md5(workout_id::text || '-4')::uuid, workout_id, exercise_id, 4, false, 3, '12-15 (hips down, slow return)', '', '', 90, '', '3', '90 sec')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
      select e.id into exercise_id from exercises e where e.scope = client_row.scope and lower(e.name) = lower('Supported Step Up') order by (e.video_url is not null and e.video_url <> '') desc, e.id limit 1;
      if exercise_id is null then
        exercise_id := md5('wb5-ex-' || client_row.scope || '-Supported Step Up')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (exercise_id, client_row.scope, 'Supported Step Up', 'Full body', 'Bodyweight', '', null)
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, sets_label, rest_label)
      values (md5(workout_id::text || '-5')::uuid, workout_id, exercise_id, 5, false, 3, '10/leg (knee-height box, slight forward lean, push through whole front foot)', '', '', 90, '', '3', '90 sec')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
      select e.id into exercise_id from exercises e where e.scope = client_row.scope and lower(e.name) = lower('Hip Abductor Machine') order by (e.video_url is not null and e.video_url <> '') desc, e.id limit 1;
      if exercise_id is null then
        exercise_id := md5('wb5-ex-' || client_row.scope || '-Hip Abductor Machine')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (exercise_id, client_row.scope, 'Hip Abductor Machine', 'Full body', 'Bodyweight', '', null)
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, sets_label, rest_label)
      values (md5(workout_id::text || '-6')::uuid, workout_id, exercise_id, 6, false, 3, '15-20 (upright or slight lean, pause open for upper glute)', '', '', 60, '', '3', '60 sec')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, sets_label = excluded.sets_label, rest_label = excluded.rest_label;

    end loop;

    insert into check_in_series (id, client_id, title, instructions, starts_on, ends_on, repeat_mode)
    select md5('wb5-checkin-' || client_row.client_id::text)::uuid, client_row.client_id,
      'Accountability Check - Log your weight and inches so I can make suggestions on what to change',
      '', '2026-12-30', '2026-12-30', 'once'
    where not exists (
      select 1 from check_in_series s
      where s.client_id = client_row.client_id and s.starts_on = '2026-12-30'
    );
  end loop;
end $$;
