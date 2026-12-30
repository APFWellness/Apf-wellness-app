-- Add fuller powerlifting sessions for weeks 1-11. Main-lift prescriptions stay as they are.
do $$
declare
  program_row record;
  workout_row record;
  next_exercise_id uuid;
  next_sort integer;
begin
  for program_row in select id, scope from programs where name = 'Powerlifting meet prep' loop
    for workout_row in
      select id, name, week_number from workouts
      where program_id = program_row.id and week_number between 1 and 11
    loop
      delete from workout_exercises we
      where we.workout_id = workout_row.id and we.sort_order > 1
        and not exists (select 1 from set_logs sl where sl.workout_exercise_id = we.id);
      select coalesce(max(sort_order), 1) into next_sort from workout_exercises where workout_id = workout_row.id;
      if workout_row.name = 'Squat' then
        select id into next_exercise_id from exercises where scope = program_row.scope and lower(name) = lower('Pause Squat') and video_url is not null and video_url <> '' order by id limit 1;
        if next_exercise_id is null then
          raise exception 'Missing demo exercise: Pause Squat';
        end if;
        if not exists (select 1 from workout_exercises where workout_id = workout_row.id and exercise_id = next_exercise_id) then
          next_sort := next_sort + 1;
          insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, notes)
          values (md5(workout_row.id::text || '-acc-2')::uuid, workout_row.id, next_exercise_id, next_sort, case when workout_row.week_number <= 4 then 3 when workout_row.week_number <= 8 then 3 else 2 end, case when workout_row.week_number <= 4 then '6' when workout_row.week_number <= 8 then '5' else '4' end, '', 120, case when workout_row.week_number <= 4 then 'RPE 7. Leave 3 reps in reserve.' when workout_row.week_number <= 8 then 'RPE 7 to 8. Keep the reps crisp.' else 'RPE 7. Do not grind.' end);
        end if;
        select id into next_exercise_id from exercises where scope = program_row.scope and lower(name) = lower('Quad Bias Leg Press') and video_url is not null and video_url <> '' order by id limit 1;
        if next_exercise_id is null then
          raise exception 'Missing demo exercise: Quad Bias Leg Press';
        end if;
        if not exists (select 1 from workout_exercises where workout_id = workout_row.id and exercise_id = next_exercise_id) then
          next_sort := next_sort + 1;
          insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, notes)
          values (md5(workout_row.id::text || '-acc-3')::uuid, workout_row.id, next_exercise_id, next_sort, case when workout_row.week_number <= 8 then 3 else 2 end, case when workout_row.week_number <= 4 then '10' else '8' end, '', case when workout_row.week_number <= 4 then 90 else 75 end, case when workout_row.week_number <= 4 then 'RPE 7 to 8. Stop with 2 reps left.' when workout_row.week_number <= 8 then 'RPE 8. Stop with 2 reps left.' else 'RPE 7. Easy, clean reps only.' end);
        end if;
        select id into next_exercise_id from exercises where scope = program_row.scope and lower(name) = lower('Machine Seated Leg Curl') and video_url is not null and video_url <> '' order by id limit 1;
        if next_exercise_id is null then
          raise exception 'Missing demo exercise: Machine Seated Leg Curl';
        end if;
        if not exists (select 1 from workout_exercises where workout_id = workout_row.id and exercise_id = next_exercise_id) then
          next_sort := next_sort + 1;
          insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, notes)
          values (md5(workout_row.id::text || '-acc-4')::uuid, workout_row.id, next_exercise_id, next_sort, case when workout_row.week_number <= 8 then 3 else 2 end, case when workout_row.week_number <= 4 then '10' else '8' end, '', case when workout_row.week_number <= 4 then 90 else 75 end, case when workout_row.week_number <= 4 then 'RPE 7 to 8. Stop with 2 reps left.' when workout_row.week_number <= 8 then 'RPE 8. Stop with 2 reps left.' else 'RPE 7. Easy, clean reps only.' end);
        end if;
        select id into next_exercise_id from exercises where scope = program_row.scope and lower(name) = lower('Barbell Hip Thrust') and video_url is not null and video_url <> '' order by id limit 1;
        if next_exercise_id is null then
          raise exception 'Missing demo exercise: Barbell Hip Thrust';
        end if;
        if not exists (select 1 from workout_exercises where workout_id = workout_row.id and exercise_id = next_exercise_id) then
          next_sort := next_sort + 1;
          insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, notes)
          values (md5(workout_row.id::text || '-acc-5')::uuid, workout_row.id, next_exercise_id, next_sort, case when workout_row.week_number <= 8 then 3 else 2 end, case when workout_row.week_number <= 4 then '10' else '8' end, '', case when workout_row.week_number <= 4 then 90 else 75 end, case when workout_row.week_number <= 4 then 'RPE 7 to 8. Stop with 2 reps left.' when workout_row.week_number <= 8 then 'RPE 8. Stop with 2 reps left.' else 'RPE 7. Easy, clean reps only.' end);
        end if;
        select id into next_exercise_id from exercises where scope = program_row.scope and lower(name) = lower('Pendlay Row') and video_url is not null and video_url <> '' order by id limit 1;
        if next_exercise_id is null then
          raise exception 'Missing demo exercise: Pendlay Row';
        end if;
        if not exists (select 1 from workout_exercises where workout_id = workout_row.id and exercise_id = next_exercise_id) then
          next_sort := next_sort + 1;
          insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, notes)
          values (md5(workout_row.id::text || '-acc-6')::uuid, workout_row.id, next_exercise_id, next_sort, case when workout_row.week_number <= 8 then 3 else 2 end, case when workout_row.week_number <= 4 then '10' else '8' end, '', case when workout_row.week_number <= 4 then 90 else 75 end, case when workout_row.week_number <= 4 then 'RPE 7 to 8. Stop with 2 reps left.' when workout_row.week_number <= 8 then 'RPE 8. Stop with 2 reps left.' else 'RPE 7. Easy, clean reps only.' end);
        end if;
        select id into next_exercise_id from exercises where scope = program_row.scope and lower(name) = lower('Elbow Plank Reach') and video_url is not null and video_url <> '' order by id limit 1;
        if next_exercise_id is null then
          raise exception 'Missing demo exercise: Elbow Plank Reach';
        end if;
        if not exists (select 1 from workout_exercises where workout_id = workout_row.id and exercise_id = next_exercise_id) then
          next_sort := next_sort + 1;
          insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, notes)
          values (md5(workout_row.id::text || '-acc-7')::uuid, workout_row.id, next_exercise_id, next_sort, case when workout_row.week_number <= 8 then 3 else 2 end, case when workout_row.week_number <= 4 then '10' else '8' end, '', case when workout_row.week_number <= 4 then 90 else 75 end, case when workout_row.week_number <= 4 then 'RPE 7 to 8. Stop with 2 reps left.' when workout_row.week_number <= 8 then 'RPE 8. Stop with 2 reps left.' else 'RPE 7. Easy, clean reps only.' end);
        end if;
      end if;
      if workout_row.name = 'Bench' then
        select id into next_exercise_id from exercises where scope = program_row.scope and lower(name) = lower('Pause Bench Press') and video_url is not null and video_url <> '' order by id limit 1;
        if next_exercise_id is null then
          raise exception 'Missing demo exercise: Pause Bench Press';
        end if;
        if not exists (select 1 from workout_exercises where workout_id = workout_row.id and exercise_id = next_exercise_id) then
          next_sort := next_sort + 1;
          insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, notes)
          values (md5(workout_row.id::text || '-acc-2')::uuid, workout_row.id, next_exercise_id, next_sort, case when workout_row.week_number <= 4 then 3 when workout_row.week_number <= 8 then 3 else 2 end, case when workout_row.week_number <= 4 then '6' when workout_row.week_number <= 8 then '5' else '4' end, '', 120, case when workout_row.week_number <= 4 then 'RPE 7. Leave 3 reps in reserve.' when workout_row.week_number <= 8 then 'RPE 7 to 8. Keep the reps crisp.' else 'RPE 7. Do not grind.' end);
        end if;
        select id into next_exercise_id from exercises where scope = program_row.scope and lower(name) = lower('Lat Pulldown Machine Wide Grip') and video_url is not null and video_url <> '' order by id limit 1;
        if next_exercise_id is null then
          raise exception 'Missing demo exercise: Lat Pulldown Machine Wide Grip';
        end if;
        if not exists (select 1 from workout_exercises where workout_id = workout_row.id and exercise_id = next_exercise_id) then
          next_sort := next_sort + 1;
          insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, notes)
          values (md5(workout_row.id::text || '-acc-3')::uuid, workout_row.id, next_exercise_id, next_sort, case when workout_row.week_number <= 8 then 3 else 2 end, case when workout_row.week_number <= 4 then '10' else '8' end, '', case when workout_row.week_number <= 4 then 90 else 75 end, case when workout_row.week_number <= 4 then 'RPE 7 to 8. Stop with 2 reps left.' when workout_row.week_number <= 8 then 'RPE 8. Stop with 2 reps left.' else 'RPE 7. Easy, clean reps only.' end);
        end if;
        select id into next_exercise_id from exercises where scope = program_row.scope and lower(name) = lower('Reverse Grip Barbell Row') and video_url is not null and video_url <> '' order by id limit 1;
        if next_exercise_id is null then
          raise exception 'Missing demo exercise: Reverse Grip Barbell Row';
        end if;
        if not exists (select 1 from workout_exercises where workout_id = workout_row.id and exercise_id = next_exercise_id) then
          next_sort := next_sort + 1;
          insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, notes)
          values (md5(workout_row.id::text || '-acc-4')::uuid, workout_row.id, next_exercise_id, next_sort, case when workout_row.week_number <= 8 then 3 else 2 end, case when workout_row.week_number <= 4 then '10' else '8' end, '', case when workout_row.week_number <= 4 then 90 else 75 end, case when workout_row.week_number <= 4 then 'RPE 7 to 8. Stop with 2 reps left.' when workout_row.week_number <= 8 then 'RPE 8. Stop with 2 reps left.' else 'RPE 7. Easy, clean reps only.' end);
        end if;
        select id into next_exercise_id from exercises where scope = program_row.scope and lower(name) = lower('Cable Rope Tricep Extension') and video_url is not null and video_url <> '' order by id limit 1;
        if next_exercise_id is null then
          raise exception 'Missing demo exercise: Cable Rope Tricep Extension';
        end if;
        if not exists (select 1 from workout_exercises where workout_id = workout_row.id and exercise_id = next_exercise_id) then
          next_sort := next_sort + 1;
          insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, notes)
          values (md5(workout_row.id::text || '-acc-5')::uuid, workout_row.id, next_exercise_id, next_sort, case when workout_row.week_number <= 8 then 3 else 2 end, case when workout_row.week_number <= 4 then '10' else '8' end, '', case when workout_row.week_number <= 4 then 90 else 75 end, case when workout_row.week_number <= 4 then 'RPE 7 to 8. Stop with 2 reps left.' when workout_row.week_number <= 8 then 'RPE 8. Stop with 2 reps left.' else 'RPE 7. Easy, clean reps only.' end);
        end if;
        select id into next_exercise_id from exercises where scope = program_row.scope and lower(name) = lower('Dumbbell Lateral Raise') and video_url is not null and video_url <> '' order by id limit 1;
        if next_exercise_id is null then
          raise exception 'Missing demo exercise: Dumbbell Lateral Raise';
        end if;
        if not exists (select 1 from workout_exercises where workout_id = workout_row.id and exercise_id = next_exercise_id) then
          next_sort := next_sort + 1;
          insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, notes)
          values (md5(workout_row.id::text || '-acc-6')::uuid, workout_row.id, next_exercise_id, next_sort, case when workout_row.week_number <= 8 then 3 else 2 end, case when workout_row.week_number <= 4 then '10' else '8' end, '', case when workout_row.week_number <= 4 then 90 else 75 end, case when workout_row.week_number <= 4 then 'RPE 7 to 8. Stop with 2 reps left.' when workout_row.week_number <= 8 then 'RPE 8. Stop with 2 reps left.' else 'RPE 7. Easy, clean reps only.' end);
        end if;
        select id into next_exercise_id from exercises where scope = program_row.scope and lower(name) = lower('Cable Pallof Press') and video_url is not null and video_url <> '' order by id limit 1;
        if next_exercise_id is null then
          raise exception 'Missing demo exercise: Cable Pallof Press';
        end if;
        if not exists (select 1 from workout_exercises where workout_id = workout_row.id and exercise_id = next_exercise_id) then
          next_sort := next_sort + 1;
          insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, notes)
          values (md5(workout_row.id::text || '-acc-7')::uuid, workout_row.id, next_exercise_id, next_sort, case when workout_row.week_number <= 8 then 3 else 2 end, case when workout_row.week_number <= 4 then '10' else '8' end, '', case when workout_row.week_number <= 4 then 90 else 75 end, case when workout_row.week_number <= 4 then 'RPE 7 to 8. Stop with 2 reps left.' when workout_row.week_number <= 8 then 'RPE 8. Stop with 2 reps left.' else 'RPE 7. Easy, clean reps only.' end);
        end if;
      end if;
      if workout_row.name = 'Deadlift' then
        select id into next_exercise_id from exercises where scope = program_row.scope and lower(name) = lower('Deficit Deadlift') and video_url is not null and video_url <> '' order by id limit 1;
        if next_exercise_id is null then
          raise exception 'Missing demo exercise: Deficit Deadlift';
        end if;
        if not exists (select 1 from workout_exercises where workout_id = workout_row.id and exercise_id = next_exercise_id) then
          next_sort := next_sort + 1;
          insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, notes)
          values (md5(workout_row.id::text || '-acc-2')::uuid, workout_row.id, next_exercise_id, next_sort, case when workout_row.week_number <= 4 then 3 when workout_row.week_number <= 8 then 3 else 2 end, case when workout_row.week_number <= 4 then '6' when workout_row.week_number <= 8 then '5' else '4' end, '', 120, case when workout_row.week_number <= 4 then 'RPE 7. Leave 3 reps in reserve.' when workout_row.week_number <= 8 then 'RPE 7 to 8. Keep the reps crisp.' else 'RPE 7. Do not grind.' end);
        end if;
        select id into next_exercise_id from exercises where scope = program_row.scope and lower(name) = lower('Barbell Romanian Deadlift') and video_url is not null and video_url <> '' order by id limit 1;
        if next_exercise_id is null then
          raise exception 'Missing demo exercise: Barbell Romanian Deadlift';
        end if;
        if not exists (select 1 from workout_exercises where workout_id = workout_row.id and exercise_id = next_exercise_id) then
          next_sort := next_sort + 1;
          insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, notes)
          values (md5(workout_row.id::text || '-acc-3')::uuid, workout_row.id, next_exercise_id, next_sort, case when workout_row.week_number <= 8 then 3 else 2 end, case when workout_row.week_number <= 4 then '10' else '8' end, '', case when workout_row.week_number <= 4 then 90 else 75 end, case when workout_row.week_number <= 4 then 'RPE 7 to 8. Stop with 2 reps left.' when workout_row.week_number <= 8 then 'RPE 8. Stop with 2 reps left.' else 'RPE 7. Easy, clean reps only.' end);
        end if;
        select id into next_exercise_id from exercises where scope = program_row.scope and lower(name) = lower('45 Degree Hyperextension') and video_url is not null and video_url <> '' order by id limit 1;
        if next_exercise_id is null then
          raise exception 'Missing demo exercise: 45 Degree Hyperextension';
        end if;
        if not exists (select 1 from workout_exercises where workout_id = workout_row.id and exercise_id = next_exercise_id) then
          next_sort := next_sort + 1;
          insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, notes)
          values (md5(workout_row.id::text || '-acc-4')::uuid, workout_row.id, next_exercise_id, next_sort, case when workout_row.week_number <= 8 then 3 else 2 end, case when workout_row.week_number <= 4 then '10' else '8' end, '', case when workout_row.week_number <= 4 then 90 else 75 end, case when workout_row.week_number <= 4 then 'RPE 7 to 8. Stop with 2 reps left.' when workout_row.week_number <= 8 then 'RPE 8. Stop with 2 reps left.' else 'RPE 7. Easy, clean reps only.' end);
        end if;
        select id into next_exercise_id from exercises where scope = program_row.scope and lower(name) = lower('Pull Up') and video_url is not null and video_url <> '' order by id limit 1;
        if next_exercise_id is null then
          raise exception 'Missing demo exercise: Pull Up';
        end if;
        if not exists (select 1 from workout_exercises where workout_id = workout_row.id and exercise_id = next_exercise_id) then
          next_sort := next_sort + 1;
          insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, notes)
          values (md5(workout_row.id::text || '-acc-5')::uuid, workout_row.id, next_exercise_id, next_sort, case when workout_row.week_number <= 8 then 3 else 2 end, case when workout_row.week_number <= 4 then '10' else '8' end, '', case when workout_row.week_number <= 4 then 90 else 75 end, case when workout_row.week_number <= 4 then 'RPE 7 to 8. Stop with 2 reps left.' when workout_row.week_number <= 8 then 'RPE 8. Stop with 2 reps left.' else 'RPE 7. Easy, clean reps only.' end);
        end if;
        select id into next_exercise_id from exercises where scope = program_row.scope and lower(name) = lower('Pendlay Row') and video_url is not null and video_url <> '' order by id limit 1;
        if next_exercise_id is null then
          raise exception 'Missing demo exercise: Pendlay Row';
        end if;
        if not exists (select 1 from workout_exercises where workout_id = workout_row.id and exercise_id = next_exercise_id) then
          next_sort := next_sort + 1;
          insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, notes)
          values (md5(workout_row.id::text || '-acc-6')::uuid, workout_row.id, next_exercise_id, next_sort, case when workout_row.week_number <= 8 then 3 else 2 end, case when workout_row.week_number <= 4 then '10' else '8' end, '', case when workout_row.week_number <= 4 then 90 else 75 end, case when workout_row.week_number <= 4 then 'RPE 7 to 8. Stop with 2 reps left.' when workout_row.week_number <= 8 then 'RPE 8. Stop with 2 reps left.' else 'RPE 7. Easy, clean reps only.' end);
        end if;
        select id into next_exercise_id from exercises where scope = program_row.scope and lower(name) = lower('Dumbbell Reverse Lunge') and video_url is not null and video_url <> '' order by id limit 1;
        if next_exercise_id is null then
          raise exception 'Missing demo exercise: Dumbbell Reverse Lunge';
        end if;
        if not exists (select 1 from workout_exercises where workout_id = workout_row.id and exercise_id = next_exercise_id) then
          next_sort := next_sort + 1;
          insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, notes)
          values (md5(workout_row.id::text || '-acc-7')::uuid, workout_row.id, next_exercise_id, next_sort, case when workout_row.week_number <= 8 then 3 else 2 end, case when workout_row.week_number <= 4 then '10' else '8' end, '', case when workout_row.week_number <= 4 then 90 else 75 end, case when workout_row.week_number <= 4 then 'RPE 7 to 8. Stop with 2 reps left.' when workout_row.week_number <= 8 then 'RPE 8. Stop with 2 reps left.' else 'RPE 7. Easy, clean reps only.' end);
        end if;
      end if;
      if workout_row.name = 'Bench volume' then
        select id into next_exercise_id from exercises where scope = program_row.scope and lower(name) = lower('Dumbbell Incline Bench Press') and video_url is not null and video_url <> '' order by id limit 1;
        if next_exercise_id is null then
          raise exception 'Missing demo exercise: Dumbbell Incline Bench Press';
        end if;
        if not exists (select 1 from workout_exercises where workout_id = workout_row.id and exercise_id = next_exercise_id) then
          next_sort := next_sort + 1;
          insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, notes)
          values (md5(workout_row.id::text || '-acc-2')::uuid, workout_row.id, next_exercise_id, next_sort, case when workout_row.week_number <= 4 then 3 when workout_row.week_number <= 8 then 3 else 2 end, case when workout_row.week_number <= 4 then '6' when workout_row.week_number <= 8 then '5' else '4' end, '', 120, case when workout_row.week_number <= 4 then 'RPE 7. Leave 3 reps in reserve.' when workout_row.week_number <= 8 then 'RPE 7 to 8. Keep the reps crisp.' else 'RPE 7. Do not grind.' end);
        end if;
        select id into next_exercise_id from exercises where scope = program_row.scope and lower(name) = lower('Barbell Overhead Press') and video_url is not null and video_url <> '' order by id limit 1;
        if next_exercise_id is null then
          raise exception 'Missing demo exercise: Barbell Overhead Press';
        end if;
        if not exists (select 1 from workout_exercises where workout_id = workout_row.id and exercise_id = next_exercise_id) then
          next_sort := next_sort + 1;
          insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, notes)
          values (md5(workout_row.id::text || '-acc-3')::uuid, workout_row.id, next_exercise_id, next_sort, case when workout_row.week_number <= 8 then 3 else 2 end, case when workout_row.week_number <= 4 then '10' else '8' end, '', case when workout_row.week_number <= 4 then 90 else 75 end, case when workout_row.week_number <= 4 then 'RPE 7 to 8. Stop with 2 reps left.' when workout_row.week_number <= 8 then 'RPE 8. Stop with 2 reps left.' else 'RPE 7. Easy, clean reps only.' end);
        end if;
        select id into next_exercise_id from exercises where scope = program_row.scope and lower(name) = lower('Dumbbell Skull Crusher') and video_url is not null and video_url <> '' order by id limit 1;
        if next_exercise_id is null then
          raise exception 'Missing demo exercise: Dumbbell Skull Crusher';
        end if;
        if not exists (select 1 from workout_exercises where workout_id = workout_row.id and exercise_id = next_exercise_id) then
          next_sort := next_sort + 1;
          insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, notes)
          values (md5(workout_row.id::text || '-acc-4')::uuid, workout_row.id, next_exercise_id, next_sort, case when workout_row.week_number <= 8 then 3 else 2 end, case when workout_row.week_number <= 4 then '10' else '8' end, '', case when workout_row.week_number <= 4 then 90 else 75 end, case when workout_row.week_number <= 4 then 'RPE 7 to 8. Stop with 2 reps left.' when workout_row.week_number <= 8 then 'RPE 8. Stop with 2 reps left.' else 'RPE 7. Easy, clean reps only.' end);
        end if;
        select id into next_exercise_id from exercises where scope = program_row.scope and lower(name) = lower('Lat Pulldown Machine Wide Grip') and video_url is not null and video_url <> '' order by id limit 1;
        if next_exercise_id is null then
          raise exception 'Missing demo exercise: Lat Pulldown Machine Wide Grip';
        end if;
        if not exists (select 1 from workout_exercises where workout_id = workout_row.id and exercise_id = next_exercise_id) then
          next_sort := next_sort + 1;
          insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, notes)
          values (md5(workout_row.id::text || '-acc-5')::uuid, workout_row.id, next_exercise_id, next_sort, case when workout_row.week_number <= 8 then 3 else 2 end, case when workout_row.week_number <= 4 then '10' else '8' end, '', case when workout_row.week_number <= 4 then 90 else 75 end, case when workout_row.week_number <= 4 then 'RPE 7 to 8. Stop with 2 reps left.' when workout_row.week_number <= 8 then 'RPE 8. Stop with 2 reps left.' else 'RPE 7. Easy, clean reps only.' end);
        end if;
        select id into next_exercise_id from exercises where scope = program_row.scope and lower(name) = lower('Cable Rope Face Pull') and video_url is not null and video_url <> '' order by id limit 1;
        if next_exercise_id is null then
          raise exception 'Missing demo exercise: Cable Rope Face Pull';
        end if;
        if not exists (select 1 from workout_exercises where workout_id = workout_row.id and exercise_id = next_exercise_id) then
          next_sort := next_sort + 1;
          insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, notes)
          values (md5(workout_row.id::text || '-acc-6')::uuid, workout_row.id, next_exercise_id, next_sort, case when workout_row.week_number <= 8 then 3 else 2 end, case when workout_row.week_number <= 4 then '10' else '8' end, '', case when workout_row.week_number <= 4 then 90 else 75 end, case when workout_row.week_number <= 4 then 'RPE 7 to 8. Stop with 2 reps left.' when workout_row.week_number <= 8 then 'RPE 8. Stop with 2 reps left.' else 'RPE 7. Easy, clean reps only.' end);
        end if;
        select id into next_exercise_id from exercises where scope = program_row.scope and lower(name) = lower('McGill Crunch') and video_url is not null and video_url <> '' order by id limit 1;
        if next_exercise_id is null then
          raise exception 'Missing demo exercise: McGill Crunch';
        end if;
        if not exists (select 1 from workout_exercises where workout_id = workout_row.id and exercise_id = next_exercise_id) then
          next_sort := next_sort + 1;
          insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, notes)
          values (md5(workout_row.id::text || '-acc-7')::uuid, workout_row.id, next_exercise_id, next_sort, case when workout_row.week_number <= 8 then 3 else 2 end, case when workout_row.week_number <= 4 then '10' else '8' end, '', case when workout_row.week_number <= 4 then 90 else 75 end, case when workout_row.week_number <= 4 then 'RPE 7 to 8. Stop with 2 reps left.' when workout_row.week_number <= 8 then 'RPE 8. Stop with 2 reps left.' else 'RPE 7. Easy, clean reps only.' end);
        end if;
      end if;
      update workouts set
        est_duration_min = case when week_number <= 4 then 85 when week_number <= 8 then 75 else 65 end,
        instruction = 'Main lift uses the week percentage of the current 1RM. Warm up before the working sets. Then complete the variation and accessories with the listed effort.'
      where id = workout_row.id;
    end loop;
  end loop;
end $$;

-- Week 12 stays a peak week, with two light accessories early in the week.
do $$
declare
  program_row record;
  workout_row record;
  next_exercise_id uuid;
  next_sort integer;
begin
  for program_row in select id, scope from programs where name = 'Powerlifting meet prep' loop
    for workout_row in
      select id, weekday from workouts where program_id = program_row.id and week_number = 12 and weekday in (1, 2)
    loop
      select coalesce(max(sort_order), 1) into next_sort from workout_exercises where workout_id = workout_row.id;
      select id into next_exercise_id from exercises
      where scope = program_row.scope and video_url is not null and video_url <> ''
        and lower(name) = case when workout_row.weekday = 1 then 'cable rope face pull' else 'cable pallof press' end
      order by id limit 1;
      if next_exercise_id is null then
        raise exception 'Missing demo exercise for week 12 accessory';
      end if;
      if not exists (select 1 from workout_exercises where workout_id = workout_row.id and exercise_id = next_exercise_id) then
        insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, notes)
        values (md5(workout_row.id::text || '-w12-light')::uuid, workout_row.id, next_exercise_id, next_sort + 1, 2, '12', '', 60, 'Light. RPE 6. Keep this easy.');
      end if;
    end loop;
  end loop;
end $$;
