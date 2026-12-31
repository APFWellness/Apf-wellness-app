-- Add Gregg Brantner Strength Jan27 without replacing Strengh Nov26 or other clients.
-- Week rows run through week 6 so Feb 8-10 still resolve under Monday-based phase weeks.
do $$
declare
  client_row record;
  next_phase_id uuid;
  next_workout_id uuid;
  next_exercise_id uuid;
  week_no integer;
begin
  for client_row in
    select c.id as client_id, c.program_id, c.scope
    from clients c
    where c.trainerize_id = 3328696 and c.program_id is not null
  loop
    update program_phases
    set ends_on = '2027-01-06',
        note = '26 Nov 2026 - 6 Jan 2027'
    where program_id = client_row.program_id
      and name = 'Strengh Nov26';

    next_phase_id := md5('gregg-strength-jan27-' || client_row.program_id::text)::uuid;
    insert into program_phases (id, program_id, name, phase_number, duration_weeks, sort_order, note, starts_on, ends_on)
    values (next_phase_id, client_row.program_id, 'Strength Jan27', 2, 5, 2, '7 Jan 2027 - 10 Feb 2027', '2027-01-07', '2027-02-10')
    on conflict (id) do update set
      name = excluded.name,
      duration_weeks = excluded.duration_weeks,
      note = excluded.note,
      starts_on = excluded.starts_on,
      ends_on = excluded.ends_on;

    update programs
    set description = '11 May 2020 - 10 Feb 2027'
    where id = client_row.program_id;

    for week_no in 1..6 loop
      next_workout_id := md5('gregg-jan27-' || client_row.program_id::text || '-' || week_no::text || '-' || 'Lowerbody1')::uuid;
      insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
      values (next_workout_id, client_row.program_id, next_phase_id, week_no, 4, 5, 'Lowerbody1', '35 min', 35, '')
      on conflict (id) do update set phase_id = excluded.phase_id, week_number = excluded.week_number, day_number = excluded.day_number, weekday = excluded.weekday, name = excluded.name, focus = excluded.focus, est_duration_min = excluded.est_duration_min, instruction = excluded.instruction;
      select e.id into next_exercise_id
      from exercises e
      where e.scope = client_row.scope
        and regexp_replace(lower(e.name), '\s+', ' ', 'g') = regexp_replace(lower('Safety Bar Box Squats'), '\s+', ' ', 'g')
      order by (e.video_url is not null and e.video_url <> '') desc, e.id
      limit 1;
      if next_exercise_id is null then
        next_exercise_id := md5('gregg-jan27-ex-' || client_row.scope || '-' || 'Safety Bar Box Squats')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (next_exercise_id, client_row.scope, 'Safety Bar Box Squats', 'Full body', 'Bodyweight', '', null)
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, group_tag, sets_label, rest_label)
      values (md5(next_workout_id::text || '-' || '1')::uuid, next_workout_id, next_exercise_id, 1, false, 4, '6-8', '', '', 90, '', null, '4', '90 sec')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, notes = excluded.notes, group_tag = excluded.group_tag, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
      select e.id into next_exercise_id
      from exercises e
      where e.scope = client_row.scope
        and regexp_replace(lower(e.name), '\s+', ' ', 'g') = regexp_replace(lower('Lateral Step Up'), '\s+', ' ', 'g')
      order by (e.video_url is not null and e.video_url <> '') desc, e.id
      limit 1;
      if next_exercise_id is null then
        next_exercise_id := md5('gregg-jan27-ex-' || client_row.scope || '-' || 'Lateral Step Up')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (next_exercise_id, client_row.scope, 'Lateral Step Up', 'Full body', 'Bodyweight', '', null)
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, group_tag, sets_label, rest_label)
      values (md5(next_workout_id::text || '-' || '2')::uuid, next_workout_id, next_exercise_id, 2, false, 3, '10', '', '', 60, '', null, '3', '60 sec')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, notes = excluded.notes, group_tag = excluded.group_tag, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
      select e.id into next_exercise_id
      from exercises e
      where e.scope = client_row.scope
        and regexp_replace(lower(e.name), '\s+', ' ', 'g') = regexp_replace(lower('Single Leg Wall Bridge'), '\s+', ' ', 'g')
      order by (e.video_url is not null and e.video_url <> '') desc, e.id
      limit 1;
      if next_exercise_id is null then
        next_exercise_id := md5('gregg-jan27-ex-' || client_row.scope || '-' || 'Single Leg Wall Bridge')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (next_exercise_id, client_row.scope, 'Single Leg Wall Bridge', 'Full body', 'Bodyweight', '', null)
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, group_tag, sets_label, rest_label)
      values (md5(next_workout_id::text || '-' || '3')::uuid, next_workout_id, next_exercise_id, 3, false, 3, '12', '', '', 60, '', null, '3', '60 sec')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, notes = excluded.notes, group_tag = excluded.group_tag, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
      select e.id into next_exercise_id
      from exercises e
      where e.scope = client_row.scope
        and regexp_replace(lower(e.name), '\s+', ' ', 'g') = regexp_replace(lower('Mini Band Side Steps (Squat Stance)'), '\s+', ' ', 'g')
      order by (e.video_url is not null and e.video_url <> '') desc, e.id
      limit 1;
      if next_exercise_id is null then
        next_exercise_id := md5('gregg-jan27-ex-' || client_row.scope || '-' || 'Mini Band Side Steps (Squat Stance)')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (next_exercise_id, client_row.scope, 'Mini Band Side Steps (Squat Stance)', 'Full body', 'Bodyweight', '1. Start by placing the Mini Band around your ankles, and descending into a half-squat position.

2. While keeping your knees in line with your toes, reach one foot out to the side. Step your opposite foot towards the first foot.

3. Move in a slow and controlled fashion while trying not to move up and down with your body. Repeat on the other side.', 'https://player.vimeo.com/video/458768733')
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, group_tag, sets_label, rest_label)
      values (md5(next_workout_id::text || '-' || '4')::uuid, next_workout_id, next_exercise_id, 4, false, 3, '20 each side', '', '', 60, '1. Start by placing the Mini Band around your ankles, and descending into a half-squat position.

2. While keeping your knees in line with your toes, reach one foot out to the side. Step your opposite foot towards the first foot.

3. Move in a slow and controlled fashion while trying not to move up and down with your body. Repeat on the other side.', null, '3', '60 sec')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, notes = excluded.notes, group_tag = excluded.group_tag, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
      select e.id into next_exercise_id
      from exercises e
      where e.scope = client_row.scope
        and regexp_replace(lower(e.name), '\s+', ' ', 'g') = regexp_replace(lower('Dumbbell Calf Raise'), '\s+', ' ', 'g')
      order by (e.video_url is not null and e.video_url <> '') desc, e.id
      limit 1;
      if next_exercise_id is null then
        next_exercise_id := md5('gregg-jan27-ex-' || client_row.scope || '-' || 'Dumbbell Calf Raise')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (next_exercise_id, client_row.scope, 'Dumbbell Calf Raise', 'Full body', 'Bodyweight', '1) When performing a calf raise, ensure that your knees are straight and try to get the full range of motion through your ankle.

2) Start by grasping a dumbbell in your left hand and standing on the edge of an elevated platform. Let both your heel drop as far as possible.

3) Keeping your body straight, raise both heels up as far as possible.

4) Pause and squeeze the calf muscle, and then slowly lower your heel back down as far as possible.

5) Repeat for desired reps.', 'https://player.vimeo.com/video/336866310')
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, group_tag, sets_label, rest_label)
      values (md5(next_workout_id::text || '-' || '5')::uuid, next_workout_id, next_exercise_id, 5, false, 3, '15', '', '', 60, '1) When performing a calf raise, ensure that your knees are straight and try to get the full range of motion through your ankle.

2) Start by grasping a dumbbell in your left hand and standing on the edge of an elevated platform. Let both your heel drop as far as possible.

3) Keeping your body straight, raise both heels up as far as possible.

4) Pause and squeeze the calf muscle, and then slowly lower your heel back down as far as possible.

5) Repeat for desired reps.', null, '3', '60 sec')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, notes = excluded.notes, group_tag = excluded.group_tag, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
      select e.id into next_exercise_id
      from exercises e
      where e.scope = client_row.scope
        and regexp_replace(lower(e.name), '\s+', ' ', 'g') = regexp_replace(lower('PD Backward Walk + Alphabet'), '\s+', ' ', 'g')
      order by (e.video_url is not null and e.video_url <> '') desc, e.id
      limit 1;
      if next_exercise_id is null then
        next_exercise_id := md5('gregg-jan27-ex-' || client_row.scope || '-' || 'PD Backward Walk + Alphabet')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (next_exercise_id, client_row.scope, 'PD Backward Walk + Alphabet', 'Full body', 'Bodyweight', 'Walk backward 20 m saying A-Z (round 2: Z-A). Reach back with toe, chest tall.', null)
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, group_tag, sets_label, rest_label)
      values (md5(next_workout_id::text || '-' || '6')::uuid, next_workout_id, next_exercise_id, 6, false, 3, '30 sec', '', '', 0, 'Walk backward 20 m saying A-Z (round 2: Z-A). Reach back with toe, chest tall.', null, '3', '')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, notes = excluded.notes, group_tag = excluded.group_tag, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
      next_workout_id := md5('gregg-jan27-' || client_row.program_id::text || '-' || week_no::text || '-' || 'Lowerbody2')::uuid;
      insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
      values (next_workout_id, client_row.program_id, next_phase_id, week_no, 2, 2, 'Lowerbody2', '41 min', 41, '')
      on conflict (id) do update set phase_id = excluded.phase_id, week_number = excluded.week_number, day_number = excluded.day_number, weekday = excluded.weekday, name = excluded.name, focus = excluded.focus, est_duration_min = excluded.est_duration_min, instruction = excluded.instruction;
      select e.id into next_exercise_id
      from exercises e
      where e.scope = client_row.scope
        and regexp_replace(lower(e.name), '\s+', ' ', 'g') = regexp_replace(lower('Angled Machine Sumo Leg Press'), '\s+', ' ', 'g')
      order by (e.video_url is not null and e.video_url <> '') desc, e.id
      limit 1;
      if next_exercise_id is null then
        next_exercise_id := md5('gregg-jan27-ex-' || client_row.scope || '-' || 'Angled Machine Sumo Leg Press')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (next_exercise_id, client_row.scope, 'Angled Machine Sumo Leg Press', 'Full body', 'Bodyweight', '1. Start seated on the leg press machine, with feet placed wider than shoulder-width apart on the plate.

2. Slowly lower the weight towards your body, while keeping your lower back in the seat, as low as you can comfortably and under control.

3. Push the weight back up to the start position. Avoid completely straightening or "locking out" the knees at the top. Repeat.', 'https://player.vimeo.com/video/444934649')
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, group_tag, sets_label, rest_label)
      values (md5(next_workout_id::text || '-' || '1')::uuid, next_workout_id, next_exercise_id, 1, false, 4, '5-6', '', '', 90, '1. Start seated on the leg press machine, with feet placed wider than shoulder-width apart on the plate.

2. Slowly lower the weight towards your body, while keeping your lower back in the seat, as low as you can comfortably and under control.

3. Push the weight back up to the start position. Avoid completely straightening or "locking out" the knees at the top. Repeat.', null, '4', '90 sec')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, notes = excluded.notes, group_tag = excluded.group_tag, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
      select e.id into next_exercise_id
      from exercises e
      where e.scope = client_row.scope
        and regexp_replace(lower(e.name), '\s+', ' ', 'g') = regexp_replace(lower('Dumbbell Bulgarian Split Squat'), '\s+', ' ', 'g')
      order by (e.video_url is not null and e.video_url <> '') desc, e.id
      limit 1;
      if next_exercise_id is null then
        next_exercise_id := md5('gregg-jan27-ex-' || client_row.scope || '-' || 'Dumbbell Bulgarian Split Squat')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (next_exercise_id, client_row.scope, 'Dumbbell Bulgarian Split Squat', 'Full body', 'Bodyweight', '1) When performing this exercise, ensure that your knee, feet and hip are in line.

2) With your feet hip-width apart, place the instep of your rear foot on a bench. Your feet should be approximately three feet apart.

3) Lower your hips toward the floor so that your rear knee comes close to the floor.

4) Pause and drive through your front heel to return to the starting position.

5) Repeat', null)
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, group_tag, sets_label, rest_label)
      values (md5(next_workout_id::text || '-' || '2')::uuid, next_workout_id, next_exercise_id, 2, false, 3, '8', '', '', 90, '1) When performing this exercise, ensure that your knee, feet and hip are in line.

2) With your feet hip-width apart, place the instep of your rear foot on a bench. Your feet should be approximately three feet apart.

3) Lower your hips toward the floor so that your rear knee comes close to the floor.

4) Pause and drive through your front heel to return to the starting position.

5) Repeat', null, '3', '90 sec')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, notes = excluded.notes, group_tag = excluded.group_tag, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
      select e.id into next_exercise_id
      from exercises e
      where e.scope = client_row.scope
        and regexp_replace(lower(e.name), '\s+', ' ', 'g') = regexp_replace(lower('45 Degree Hyperextension'), '\s+', ' ', 'g')
      order by (e.video_url is not null and e.video_url <> '') desc, e.id
      limit 1;
      if next_exercise_id is null then
        next_exercise_id := md5('gregg-jan27-ex-' || client_row.scope || '-' || '45 Degree Hyperextension')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (next_exercise_id, client_row.scope, '45 Degree Hyperextension', 'Full body', 'Bodyweight', '', null)
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, group_tag, sets_label, rest_label)
      values (md5(next_workout_id::text || '-' || '3')::uuid, next_workout_id, next_exercise_id, 3, false, 3, '12', '', '', 90, '', null, '3', '90 sec')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, notes = excluded.notes, group_tag = excluded.group_tag, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
      select e.id into next_exercise_id
      from exercises e
      where e.scope = client_row.scope
        and regexp_replace(lower(e.name), '\s+', ' ', 'g') = regexp_replace(lower('Machine Lying Leg Curl'), '\s+', ' ', 'g')
      order by (e.video_url is not null and e.video_url <> '') desc, e.id
      limit 1;
      if next_exercise_id is null then
        next_exercise_id := md5('gregg-jan27-ex-' || client_row.scope || '-' || 'Machine Lying Leg Curl')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (next_exercise_id, client_row.scope, 'Machine Lying Leg Curl', 'Full body', 'Bodyweight', '1.When performing the leg curl, what you wanna do is ensure that the bottom pad is just above the ankles and the top pad is above your knee.

2.You don’t want the pad resting on your knee cap.

3.Also, ensure that the weights don’t tap down between your repetitions.

4. Keeping the torso flat on the bench, ensure your legs are fully stretched.

5.Position your toes straight. This will be your starting position.

6.Begin by curling your leg up as far as you can.

7.Lower back to the starting position.', null)
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, group_tag, sets_label, rest_label)
      values (md5(next_workout_id::text || '-' || '4')::uuid, next_workout_id, next_exercise_id, 4, false, 3, '10-12', '', '', 0, '1.When performing the leg curl, what you wanna do is ensure that the bottom pad is just above the ankles and the top pad is above your knee.

2.You don’t want the pad resting on your knee cap.

3.Also, ensure that the weights don’t tap down between your repetitions.

4. Keeping the torso flat on the bench, ensure your legs are fully stretched.

5.Position your toes straight. This will be your starting position.

6.Begin by curling your leg up as far as you can.

7.Lower back to the starting position.', 'Superset A', '3', '')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, notes = excluded.notes, group_tag = excluded.group_tag, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
      select e.id into next_exercise_id
      from exercises e
      where e.scope = client_row.scope
        and regexp_replace(lower(e.name), '\s+', ' ', 'g') = regexp_replace(lower('Slant Board Step Down'), '\s+', ' ', 'g')
      order by (e.video_url is not null and e.video_url <> '') desc, e.id
      limit 1;
      if next_exercise_id is null then
        next_exercise_id := md5('gregg-jan27-ex-' || client_row.scope || '-' || 'Slant Board Step Down')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (next_exercise_id, client_row.scope, 'Slant Board Step Down', 'Full body', 'Bodyweight', '', null)
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, group_tag, sets_label, rest_label)
      values (md5(next_workout_id::text || '-' || '5')::uuid, next_workout_id, next_exercise_id, 5, false, 3, '15', '', '', 90, '', 'Superset A', '3', '90 sec')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, notes = excluded.notes, group_tag = excluded.group_tag, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
      select e.id into next_exercise_id
      from exercises e
      where e.scope = client_row.scope
        and regexp_replace(lower(e.name), '\s+', ' ', 'g') = regexp_replace(lower('Tibialis Raise'), '\s+', ' ', 'g')
      order by (e.video_url is not null and e.video_url <> '') desc, e.id
      limit 1;
      if next_exercise_id is null then
        next_exercise_id := md5('gregg-jan27-ex-' || client_row.scope || '-' || 'Tibialis Raise')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (next_exercise_id, client_row.scope, 'Tibialis Raise', 'Full body', 'Bodyweight', '', null)
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, group_tag, sets_label, rest_label)
      values (md5(next_workout_id::text || '-' || '6')::uuid, next_workout_id, next_exercise_id, 6, false, 3, '12 (1-2-1)', '', '', 30, '', null, '3', '30 sec')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, notes = excluded.notes, group_tag = excluded.group_tag, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
      select e.id into next_exercise_id
      from exercises e
      where e.scope = client_row.scope
        and regexp_replace(lower(e.name), '\s+', ' ', 'g') = regexp_replace(lower('PD Lateral Step with Big Arm Reach'), '\s+', ' ', 'g')
      order by (e.video_url is not null and e.video_url <> '') desc, e.id
      limit 1;
      if next_exercise_id is null then
        next_exercise_id := md5('gregg-jan27-ex-' || client_row.scope || '-' || 'PD Lateral Step with Big Arm Reach')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (next_exercise_id, client_row.scope, 'PD Lateral Step with Big Arm Reach', 'Full body', 'Bodyweight', 'Big side step, arms reach wide.', null)
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, group_tag, sets_label, rest_label)
      values (md5(next_workout_id::text || '-' || '7')::uuid, next_workout_id, next_exercise_id, 7, false, 3, '30 sec', '', '', 0, 'Big side step, arms reach wide.', null, '3', '')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, notes = excluded.notes, group_tag = excluded.group_tag, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
      next_workout_id := md5('gregg-jan27-' || client_row.program_id::text || '-' || week_no::text || '-' || 'Upperbody1')::uuid;
      insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
      values (next_workout_id, client_row.program_id, next_phase_id, week_no, 1, 1, 'Upperbody1', '42 min', 42, '')
      on conflict (id) do update set phase_id = excluded.phase_id, week_number = excluded.week_number, day_number = excluded.day_number, weekday = excluded.weekday, name = excluded.name, focus = excluded.focus, est_duration_min = excluded.est_duration_min, instruction = excluded.instruction;
      select e.id into next_exercise_id
      from exercises e
      where e.scope = client_row.scope
        and regexp_replace(lower(e.name), '\s+', ' ', 'g') = regexp_replace(lower('High Incline Press'), '\s+', ' ', 'g')
      order by (e.video_url is not null and e.video_url <> '') desc, e.id
      limit 1;
      if next_exercise_id is null then
        next_exercise_id := md5('gregg-jan27-ex-' || client_row.scope || '-' || 'High Incline Press')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (next_exercise_id, client_row.scope, 'High Incline Press', 'Full body', 'Bodyweight', '', null)
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, group_tag, sets_label, rest_label)
      values (md5(next_workout_id::text || '-' || '1')::uuid, next_workout_id, next_exercise_id, 1, false, 3, '8-10', '', '', 0, '', 'Superset A', '3', '')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, notes = excluded.notes, group_tag = excluded.group_tag, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
      select e.id into next_exercise_id
      from exercises e
      where e.scope = client_row.scope
        and regexp_replace(lower(e.name), '\s+', ' ', 'g') = regexp_replace(lower('Helms Row'), '\s+', ' ', 'g')
      order by (e.video_url is not null and e.video_url <> '') desc, e.id
      limit 1;
      if next_exercise_id is null then
        next_exercise_id := md5('gregg-jan27-ex-' || client_row.scope || '-' || 'Helms Row')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (next_exercise_id, client_row.scope, 'Helms Row', 'Full body', 'Bodyweight', '', null)
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, group_tag, sets_label, rest_label)
      values (md5(next_workout_id::text || '-' || '2')::uuid, next_workout_id, next_exercise_id, 2, false, 3, '8-10', '', '', 90, '', 'Superset A', '3', '90 sec')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, notes = excluded.notes, group_tag = excluded.group_tag, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
      select e.id into next_exercise_id
      from exercises e
      where e.scope = client_row.scope
        and regexp_replace(lower(e.name), '\s+', ' ', 'g') = regexp_replace(lower('Cable Bent Over Chest Fly'), '\s+', ' ', 'g')
      order by (e.video_url is not null and e.video_url <> '') desc, e.id
      limit 1;
      if next_exercise_id is null then
        next_exercise_id := md5('gregg-jan27-ex-' || client_row.scope || '-' || 'Cable Bent Over Chest Fly')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (next_exercise_id, client_row.scope, 'Cable Bent Over Chest Fly', 'Full body', 'Bodyweight', '1.Bend over at the waist holding handles with your arms straight out to your sides at shoulder height and your feet split.

2.Pull the handles down together in front until they meet, keeping your arms straight.

3.Return to starting position.

4.Repeat.', 'https://player.vimeo.com/video/169981172')
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, group_tag, sets_label, rest_label)
      values (md5(next_workout_id::text || '-' || '3')::uuid, next_workout_id, next_exercise_id, 3, false, 3, '8-10', '', '', 0, '1.Bend over at the waist holding handles with your arms straight out to your sides at shoulder height and your feet split.

2.Pull the handles down together in front until they meet, keeping your arms straight.

3.Return to starting position.

4.Repeat.', 'Superset B', '3', '')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, notes = excluded.notes, group_tag = excluded.group_tag, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
      select e.id into next_exercise_id
      from exercises e
      where e.scope = client_row.scope
        and regexp_replace(lower(e.name), '\s+', ' ', 'g') = regexp_replace(lower('Cable Rope Face Pull'), '\s+', ' ', 'g')
      order by (e.video_url is not null and e.video_url <> '') desc, e.id
      limit 1;
      if next_exercise_id is null then
        next_exercise_id := md5('gregg-jan27-ex-' || client_row.scope || '-' || 'Cable Rope Face Pull')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (next_exercise_id, client_row.scope, 'Cable Rope Face Pull', 'Full body', 'Bodyweight', '1.Stand upright holding a rope with your palms facing each other arms straight at shoulder height and your back flat.

2.Pull the rope straight in toward your face, bending elbows up and high, full extension.

3.Remain upright throughout and do not sway back and forth.', null)
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, group_tag, sets_label, rest_label)
      values (md5(next_workout_id::text || '-' || '4')::uuid, next_workout_id, next_exercise_id, 4, false, 3, '12-15', '', '', 90, '1.Stand upright holding a rope with your palms facing each other arms straight at shoulder height and your back flat.

2.Pull the rope straight in toward your face, bending elbows up and high, full extension.

3.Remain upright throughout and do not sway back and forth.', 'Superset B', '3', '90 sec')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, notes = excluded.notes, group_tag = excluded.group_tag, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
      select e.id into next_exercise_id
      from exercises e
      where e.scope = client_row.scope
        and regexp_replace(lower(e.name), '\s+', ' ', 'g') = regexp_replace(lower('Landmine Press'), '\s+', ' ', 'g')
      order by (e.video_url is not null and e.video_url <> '') desc, e.id
      limit 1;
      if next_exercise_id is null then
        next_exercise_id := md5('gregg-jan27-ex-' || client_row.scope || '-' || 'Landmine Press')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (next_exercise_id, client_row.scope, 'Landmine Press', 'Full body', 'Bodyweight', 'Stand facing the landmine with the barbell end in both hands at chest level. Feet shoulder-width apart. Press the bar upward and forward until arms are fully extended. Lower with control. Great for shoulders and chest.', 'https://player.vimeo.com/video/1096326040')
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, group_tag, sets_label, rest_label)
      values (md5(next_workout_id::text || '-' || '5')::uuid, next_workout_id, next_exercise_id, 5, false, 3, '8-10', '', '', 0, 'Stand facing the landmine with the barbell end in both hands at chest level. Feet shoulder-width apart. Press the bar upward and forward until arms are fully extended. Lower with control. Great for shoulders and chest.', 'Superset C', '3', '')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, notes = excluded.notes, group_tag = excluded.group_tag, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
      select e.id into next_exercise_id
      from exercises e
      where e.scope = client_row.scope
        and regexp_replace(lower(e.name), '\s+', ' ', 'g') = regexp_replace(lower('Horizontal Tricep Ext'), '\s+', ' ', 'g')
      order by (e.video_url is not null and e.video_url <> '') desc, e.id
      limit 1;
      if next_exercise_id is null then
        next_exercise_id := md5('gregg-jan27-ex-' || client_row.scope || '-' || 'Horizontal Tricep Ext')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (next_exercise_id, client_row.scope, 'Horizontal Tricep Ext', 'Full body', 'Bodyweight', 'https://youtube.com/embed/RST-pybes74?feature=share', null)
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, group_tag, sets_label, rest_label)
      values (md5(next_workout_id::text || '-' || '6')::uuid, next_workout_id, next_exercise_id, 6, false, 3, '8-10', '', '', 0, 'https://youtube.com/embed/RST-pybes74?feature=share', 'Superset C', '3', '')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, notes = excluded.notes, group_tag = excluded.group_tag, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
      select e.id into next_exercise_id
      from exercises e
      where e.scope = client_row.scope
        and regexp_replace(lower(e.name), '\s+', ' ', 'g') = regexp_replace(lower('Bent Elbow Lateral Raise'), '\s+', ' ', 'g')
      order by (e.video_url is not null and e.video_url <> '') desc, e.id
      limit 1;
      if next_exercise_id is null then
        next_exercise_id := md5('gregg-jan27-ex-' || client_row.scope || '-' || 'Bent Elbow Lateral Raise')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (next_exercise_id, client_row.scope, 'Bent Elbow Lateral Raise', 'Full body', 'Bodyweight', '', null)
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, group_tag, sets_label, rest_label)
      values (md5(next_workout_id::text || '-' || '7')::uuid, next_workout_id, next_exercise_id, 7, false, 3, '12-15', '', '', 90, '', 'Superset C', '3', '90 sec')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, notes = excluded.notes, group_tag = excluded.group_tag, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
      select e.id into next_exercise_id
      from exercises e
      where e.scope = client_row.scope
        and regexp_replace(lower(e.name), '\s+', ' ', 'g') = regexp_replace(lower('Stability Ball Dead Bug'), '\s+', ' ', 'g')
      order by (e.video_url is not null and e.video_url <> '') desc, e.id
      limit 1;
      if next_exercise_id is null then
        next_exercise_id := md5('gregg-jan27-ex-' || client_row.scope || '-' || 'Stability Ball Dead Bug')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (next_exercise_id, client_row.scope, 'Stability Ball Dead Bug', 'Full body', 'Bodyweight', '1) When performing this exercise, you''ll want to keep your abdominal pulled in.

2) If you have a small towel, place it under your lumbar spine. This will help you maintain neutral spine and give you something to push against while performing the exercise.

3) Begin lying on your back while squeezing the ball between your knees and your arms. This will be your starting position.

4) Initiate the exercise by extending one leg, straightening the knee and hip to bring the leg towards the ground. Only go as far as you can to maintain your back against the ground. And move the opposite hand towards the ground above your head.

5) Your lumbar position must be maintained against the towel throughout the exercise.

6) Keep your abdominals drawn in and tight, and return the moving leg and arm to the starting position.', 'https://player.vimeo.com/video/336866452')
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, group_tag, sets_label, rest_label)
      values (md5(next_workout_id::text || '-' || '8')::uuid, next_workout_id, next_exercise_id, 8, false, 3, '10 each side', '', '', 60, '1) When performing this exercise, you''ll want to keep your abdominal pulled in.

2) If you have a small towel, place it under your lumbar spine. This will help you maintain neutral spine and give you something to push against while performing the exercise.

3) Begin lying on your back while squeezing the ball between your knees and your arms. This will be your starting position.

4) Initiate the exercise by extending one leg, straightening the knee and hip to bring the leg towards the ground. Only go as far as you can to maintain your back against the ground. And move the opposite hand towards the ground above your head.

5) Your lumbar position must be maintained against the towel throughout the exercise.

6) Keep your abdominals drawn in and tight, and return the moving leg and arm to the starting position.', null, '3', '60 sec')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, notes = excluded.notes, group_tag = excluded.group_tag, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
      select e.id into next_exercise_id
      from exercises e
      where e.scope = client_row.scope
        and regexp_replace(lower(e.name), '\s+', ' ', 'g') = regexp_replace(lower('PD Single-Leg Balance with Support'), '\s+', ' ', 'g')
      order by (e.video_url is not null and e.video_url <> '') desc, e.id
      limit 1;
      if next_exercise_id is null then
        next_exercise_id := md5('gregg-jan27-ex-' || client_row.scope || '-' || 'PD Single-Leg Balance with Support')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (next_exercise_id, client_row.scope, 'PD Single-Leg Balance with Support', 'Full body', 'Bodyweight', 'Hold a rail or chair; stand tall.', null)
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, group_tag, sets_label, rest_label)
      values (md5(next_workout_id::text || '-' || '9')::uuid, next_workout_id, next_exercise_id, 9, false, 3, '30 sec', '', '', 0, 'Hold a rail or chair; stand tall.', null, '3', '')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, notes = excluded.notes, group_tag = excluded.group_tag, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
      next_workout_id := md5('gregg-jan27-' || client_row.program_id::text || '-' || week_no::text || '-' || 'Upperbody2')::uuid;
      insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
      values (next_workout_id, client_row.program_id, next_phase_id, week_no, 3, 4, 'Upperbody2', '37 min', 37, '')
      on conflict (id) do update set phase_id = excluded.phase_id, week_number = excluded.week_number, day_number = excluded.day_number, weekday = excluded.weekday, name = excluded.name, focus = excluded.focus, est_duration_min = excluded.est_duration_min, instruction = excluded.instruction;
      select e.id into next_exercise_id
      from exercises e
      where e.scope = client_row.scope
        and regexp_replace(lower(e.name), '\s+', ' ', 'g') = regexp_replace(lower('Barbell Bench Press'), '\s+', ' ', 'g')
      order by (e.video_url is not null and e.video_url <> '') desc, e.id
      limit 1;
      if next_exercise_id is null then
        next_exercise_id := md5('gregg-jan27-ex-' || client_row.scope || '-' || 'Barbell Bench Press')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (next_exercise_id, client_row.scope, 'Barbell Bench Press', 'Full body', 'Bodyweight', '1) Lie on a flat bench and start by holding a barbell above your chest with your hands slightly wider than shoulder width.

2) Slowly lower the barbell to the middle of your chest and then press the barbell back up to the same start position until your arms are straight.

3) Repeat.', null)
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, group_tag, sets_label, rest_label)
      values (md5(next_workout_id::text || '-' || '1')::uuid, next_workout_id, next_exercise_id, 1, false, 4, '8-10', '', '', 90, '1) Lie on a flat bench and start by holding a barbell above your chest with your hands slightly wider than shoulder width.

2) Slowly lower the barbell to the middle of your chest and then press the barbell back up to the same start position until your arms are straight.

3) Repeat.', null, '4', '90 sec')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, notes = excluded.notes, group_tag = excluded.group_tag, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
      select e.id into next_exercise_id
      from exercises e
      where e.scope = client_row.scope
        and regexp_replace(lower(e.name), '\s+', ' ', 'g') = regexp_replace(lower('Pull Up'), '\s+', ' ', 'g')
      order by (e.video_url is not null and e.video_url <> '') desc, e.id
      limit 1;
      if next_exercise_id is null then
        next_exercise_id := md5('gregg-jan27-ex-' || client_row.scope || '-' || 'Pull Up')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (next_exercise_id, client_row.scope, 'Pull Up', 'Full body', 'Bodyweight', '1.Place your hands shoulder width apart and grab the pull up bar. Palms facing away from you, arms and legs straightened making your body hang.

2.Pull your body upwards until your chin is just over the bar.

3.Lower your body returning to starting position.

4.Repeat.', null)
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, group_tag, sets_label, rest_label)
      values (md5(next_workout_id::text || '-' || '2')::uuid, next_workout_id, next_exercise_id, 2, false, 4, '6-8', '', '', 90, '1.Place your hands shoulder width apart and grab the pull up bar. Palms facing away from you, arms and legs straightened making your body hang.

2.Pull your body upwards until your chin is just over the bar.

3.Lower your body returning to starting position.

4.Repeat.', null, '4', '90 sec')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, notes = excluded.notes, group_tag = excluded.group_tag, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
      select e.id into next_exercise_id
      from exercises e
      where e.scope = client_row.scope
        and regexp_replace(lower(e.name), '\s+', ' ', 'g') = regexp_replace(lower('Machine Seated Shoulder Press'), '\s+', ' ', 'g')
      order by (e.video_url is not null and e.video_url <> '') desc, e.id
      limit 1;
      if next_exercise_id is null then
        next_exercise_id := md5('gregg-jan27-ex-' || client_row.scope || '-' || 'Machine Seated Shoulder Press')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (next_exercise_id, client_row.scope, 'Machine Seated Shoulder Press', 'Full body', 'Bodyweight', '1.Sit upright at a shoulder press machine, holding the inside handles at shoulder height with your palms facing in and your elbows bent.

2.Press the handles overhead, extending your arms fully.

3.Lower the handles returning to starting position.

4.Repeat.', null)
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, group_tag, sets_label, rest_label)
      values (md5(next_workout_id::text || '-' || '3')::uuid, next_workout_id, next_exercise_id, 3, false, 1, '8-10', '', '', 0, '1.Sit upright at a shoulder press machine, holding the inside handles at shoulder height with your palms facing in and your elbows bent.

2.Press the handles overhead, extending your arms fully.

3.Lower the handles returning to starting position.

4.Repeat.', null, '1', '')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, notes = excluded.notes, group_tag = excluded.group_tag, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
      select e.id into next_exercise_id
      from exercises e
      where e.scope = client_row.scope
        and regexp_replace(lower(e.name), '\s+', ' ', 'g') = regexp_replace(lower('Crossbody Hammer Curl'), '\s+', ' ', 'g')
      order by (e.video_url is not null and e.video_url <> '') desc, e.id
      limit 1;
      if next_exercise_id is null then
        next_exercise_id := md5('gregg-jan27-ex-' || client_row.scope || '-' || 'Crossbody Hammer Curl')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (next_exercise_id, client_row.scope, 'Crossbody Hammer Curl', 'Full body', 'Bodyweight', '', null)
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, group_tag, sets_label, rest_label)
      values (md5(next_workout_id::text || '-' || '4')::uuid, next_workout_id, next_exercise_id, 4, false, 3, '8-10', '', '', 0, '', 'Superset A', '3', '')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, notes = excluded.notes, group_tag = excluded.group_tag, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
      select e.id into next_exercise_id
      from exercises e
      where e.scope = client_row.scope
        and regexp_replace(lower(e.name), '\s+', ' ', 'g') = regexp_replace(lower('Cable Palms Up Rear Delt Crossover'), '\s+', ' ', 'g')
      order by (e.video_url is not null and e.video_url <> '') desc, e.id
      limit 1;
      if next_exercise_id is null then
        next_exercise_id := md5('gregg-jan27-ex-' || client_row.scope || '-' || 'Cable Palms Up Rear Delt Crossover')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (next_exercise_id, client_row.scope, 'Cable Palms Up Rear Delt Crossover', 'Full body', 'Bodyweight', '1.Stand upright holding the handles with your arms extending away from the body at shoulder level, palms up.

2.Extend your arms to the side, straight out at both sides.

3.Return your arms back to starting position.

4.Repeat.', 'https://player.vimeo.com/video/336867551')
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, group_tag, sets_label, rest_label)
      values (md5(next_workout_id::text || '-' || '5')::uuid, next_workout_id, next_exercise_id, 5, false, 3, '12-15', '', '', 90, '1.Stand upright holding the handles with your arms extending away from the body at shoulder level, palms up.

2.Extend your arms to the side, straight out at both sides.

3.Return your arms back to starting position.

4.Repeat.', 'Superset A', '3', '90 sec')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, notes = excluded.notes, group_tag = excluded.group_tag, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
      select e.id into next_exercise_id
      from exercises e
      where e.scope = client_row.scope
        and regexp_replace(lower(e.name), '\s+', ' ', 'g') = regexp_replace(lower('Modified Side Plank'), '\s+', ' ', 'g')
      order by (e.video_url is not null and e.video_url <> '') desc, e.id
      limit 1;
      if next_exercise_id is null then
        next_exercise_id := md5('gregg-jan27-ex-' || client_row.scope || '-' || 'Modified Side Plank')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (next_exercise_id, client_row.scope, 'Modified Side Plank', 'Full body', 'Bodyweight', '', null)
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, group_tag, sets_label, rest_label)
      values (md5(next_workout_id::text || '-' || '6')::uuid, next_workout_id, next_exercise_id, 6, false, 3, '5 (10 sec hold)', '', '', 30, '', null, '3', '30 sec')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, notes = excluded.notes, group_tag = excluded.group_tag, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
      select e.id into next_exercise_id
      from exercises e
      where e.scope = client_row.scope
        and regexp_replace(lower(e.name), '\s+', ' ', 'g') = regexp_replace(lower('PD Cross-Body Toe Touch'), '\s+', ' ', 'g')
      order by (e.video_url is not null and e.video_url <> '') desc, e.id
      limit 1;
      if next_exercise_id is null then
        next_exercise_id := md5('gregg-jan27-ex-' || client_row.scope || '-' || 'PD Cross-Body Toe Touch')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (next_exercise_id, client_row.scope, 'PD Cross-Body Toe Touch', 'Full body', 'Bodyweight', 'Reach hand to opposite toe, alternate.', null)
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, group_tag, sets_label, rest_label)
      values (md5(next_workout_id::text || '-' || '7')::uuid, next_workout_id, next_exercise_id, 7, false, 3, '30 sec', '', '', 0, 'Reach hand to opposite toe, alternate.', null, '3', '')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, notes = excluded.notes, group_tag = excluded.group_tag, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
      next_workout_id := md5('gregg-jan27-' || client_row.program_id::text || '-' || week_no::text || '-' || 'Upperbody3')::uuid;
      insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
      values (next_workout_id, client_row.program_id, next_phase_id, week_no, 5, 6, 'Upperbody3', '45 min', 45, '')
      on conflict (id) do update set phase_id = excluded.phase_id, week_number = excluded.week_number, day_number = excluded.day_number, weekday = excluded.weekday, name = excluded.name, focus = excluded.focus, est_duration_min = excluded.est_duration_min, instruction = excluded.instruction;
      select e.id into next_exercise_id
      from exercises e
      where e.scope = client_row.scope
        and regexp_replace(lower(e.name), '\s+', ' ', 'g') = regexp_replace(lower('Hammer Strength Chest Press'), '\s+', ' ', 'g')
      order by (e.video_url is not null and e.video_url <> '') desc, e.id
      limit 1;
      if next_exercise_id is null then
        next_exercise_id := md5('gregg-jan27-ex-' || client_row.scope || '-' || 'Hammer Strength Chest Press')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (next_exercise_id, client_row.scope, 'Hammer Strength Chest Press', 'Full body', 'Bodyweight', '', null)
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, group_tag, sets_label, rest_label)
      values (md5(next_workout_id::text || '-' || '1')::uuid, next_workout_id, next_exercise_id, 1, false, 4, '8-12', '', '', 90, '', null, '4', '90 sec')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, notes = excluded.notes, group_tag = excluded.group_tag, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
      select e.id into next_exercise_id
      from exercises e
      where e.scope = client_row.scope
        and regexp_replace(lower(e.name), '\s+', ' ', 'g') = regexp_replace(lower('High Incline Chest Fly'), '\s+', ' ', 'g')
      order by (e.video_url is not null and e.video_url <> '') desc, e.id
      limit 1;
      if next_exercise_id is null then
        next_exercise_id := md5('gregg-jan27-ex-' || client_row.scope || '-' || 'High Incline Chest Fly')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (next_exercise_id, client_row.scope, 'High Incline Chest Fly', 'Full body', 'Bodyweight', '', null)
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, group_tag, sets_label, rest_label)
      values (md5(next_workout_id::text || '-' || '2')::uuid, next_workout_id, next_exercise_id, 2, false, 3, '12-15', '', '', 90, '', null, '3', '90 sec')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, notes = excluded.notes, group_tag = excluded.group_tag, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
      select e.id into next_exercise_id
      from exercises e
      where e.scope = client_row.scope
        and regexp_replace(lower(e.name), '\s+', ' ', 'g') = regexp_replace(lower('Lat Pulldown with V-Bar'), '\s+', ' ', 'g')
      order by (e.video_url is not null and e.video_url <> '') desc, e.id
      limit 1;
      if next_exercise_id is null then
        next_exercise_id := md5('gregg-jan27-ex-' || client_row.scope || '-' || 'Lat Pulldown with V-Bar')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (next_exercise_id, client_row.scope, 'Lat Pulldown with V-Bar', 'Full body', 'Bodyweight', '', null)
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, group_tag, sets_label, rest_label)
      values (md5(next_workout_id::text || '-' || '3')::uuid, next_workout_id, next_exercise_id, 3, false, 4, '8-10', '', '', 90, '', null, '4', '90 sec')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, notes = excluded.notes, group_tag = excluded.group_tag, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
      select e.id into next_exercise_id
      from exercises e
      where e.scope = client_row.scope
        and regexp_replace(lower(e.name), '\s+', ' ', 'g') = regexp_replace(lower('Seated Reverse Fly'), '\s+', ' ', 'g')
      order by (e.video_url is not null and e.video_url <> '') desc, e.id
      limit 1;
      if next_exercise_id is null then
        next_exercise_id := md5('gregg-jan27-ex-' || client_row.scope || '-' || 'Seated Reverse Fly')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (next_exercise_id, client_row.scope, 'Seated Reverse Fly', 'Full body', 'Bodyweight', '1) While performing the reverse fly, imagine that you are trying to squeeze a grape between your shoulder blades.

2) Keep your arms mostly straight with a soft elbow bend.

3) Then forward.', 'https://player.vimeo.com/video/151124051')
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, group_tag, sets_label, rest_label)
      values (md5(next_workout_id::text || '-' || '4')::uuid, next_workout_id, next_exercise_id, 4, false, 3, '8-10', '', '', 0, '1) While performing the reverse fly, imagine that you are trying to squeeze a grape between your shoulder blades.

2) Keep your arms mostly straight with a soft elbow bend.

3) Then forward.', 'Superset A', '3', '')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, notes = excluded.notes, group_tag = excluded.group_tag, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
      select e.id into next_exercise_id
      from exercises e
      where e.scope = client_row.scope
        and regexp_replace(lower(e.name), '\s+', ' ', 'g') = regexp_replace(lower('DB External Shoulder Rotation'), '\s+', ' ', 'g')
      order by (e.video_url is not null and e.video_url <> '') desc, e.id
      limit 1;
      if next_exercise_id is null then
        next_exercise_id := md5('gregg-jan27-ex-' || client_row.scope || '-' || 'DB External Shoulder Rotation')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (next_exercise_id, client_row.scope, 'DB External Shoulder Rotation', 'Full body', 'Bodyweight', '', null)
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, group_tag, sets_label, rest_label)
      values (md5(next_workout_id::text || '-' || '5')::uuid, next_workout_id, next_exercise_id, 5, false, 3, '8-10', '', '', 90, '', 'Superset A', '3', '90 sec')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, notes = excluded.notes, group_tag = excluded.group_tag, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
      select e.id into next_exercise_id
      from exercises e
      where e.scope = client_row.scope
        and regexp_replace(lower(e.name), '\s+', ' ', 'g') = regexp_replace(lower('Cable Split Stance Pallof Press'), '\s+', ' ', 'g')
      order by (e.video_url is not null and e.video_url <> '') desc, e.id
      limit 1;
      if next_exercise_id is null then
        next_exercise_id := md5('gregg-jan27-ex-' || client_row.scope || '-' || 'Cable Split Stance Pallof Press')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (next_exercise_id, client_row.scope, 'Cable Split Stance Pallof Press', 'Full body', 'Bodyweight', 'In a staggered stance, hold the cable at your chest. Press it straight out and resist rotation through your torso. Bring it back with control.', 'https://player.vimeo.com/video/1090924828')
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, group_tag, sets_label, rest_label)
      values (md5(next_workout_id::text || '-' || '6')::uuid, next_workout_id, next_exercise_id, 6, false, 3, '10', '', '', 60, 'In a staggered stance, hold the cable at your chest. Press it straight out and resist rotation through your torso. Bring it back with control.', null, '3', '60 sec')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, notes = excluded.notes, group_tag = excluded.group_tag, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
      select e.id into next_exercise_id
      from exercises e
      where e.scope = client_row.scope
        and regexp_replace(lower(e.name), '\s+', ' ', 'g') = regexp_replace(lower('PD Finger Opposition Speed Taps'), '\s+', ' ', 'g')
      order by (e.video_url is not null and e.video_url <> '') desc, e.id
      limit 1;
      if next_exercise_id is null then
        next_exercise_id := md5('gregg-jan27-ex-' || client_row.scope || '-' || 'PD Finger Opposition Speed Taps')::uuid;
        insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
        values (next_exercise_id, client_row.scope, 'PD Finger Opposition Speed Taps', 'Full body', 'Bodyweight', 'Tap thumb to each finger fast, both hands; round 2 hands go opposite directions.', null)
        on conflict (id) do nothing;
      end if;
      insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, group_tag, sets_label, rest_label)
      values (md5(next_workout_id::text || '-' || '7')::uuid, next_workout_id, next_exercise_id, 7, false, 3, '30 sec', '', '', 0, 'Tap thumb to each finger fast, both hands; round 2 hands go opposite directions.', null, '3', '')
      on conflict (id) do update set exercise_id = excluded.exercise_id, sort_order = excluded.sort_order, sets = excluded.sets, reps = excluded.reps, rest_seconds = excluded.rest_seconds, notes = excluded.notes, group_tag = excluded.group_tag, sets_label = excluded.sets_label, rest_label = excluded.rest_label;
    end loop;
  end loop;
end $$;
