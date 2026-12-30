-- Rotate powerlifting accessories every 4 weeks. Weeks 1-4 stay as they are.
-- Main lifts stay. Logged accessories are kept so existing set logs remain attached.
do $$
declare
  program_row record;
  workout_row record;
  slot_row record;
  next_exercise_id uuid;
  next_sort integer;
  variation_sets integer;
  variation_reps text;
  variation_notes text;
  accessory_sets integer;
  accessory_reps text;
  accessory_rest integer;
  accessory_notes text;
begin
  for program_row in select id, scope from programs where name = 'Powerlifting meet prep' loop
    for workout_row in
      select id, name, week_number from workouts
      where program_id = program_row.id and week_number between 5 and 11
    loop
      delete from workout_exercises we
      where we.workout_id = workout_row.id and we.sort_order > 1
        and not exists (select 1 from set_logs sl where sl.workout_exercise_id = we.id);

      if workout_row.week_number <= 8 then
        variation_sets := 3;
        variation_reps := '5';
        variation_notes := 'RPE 7 to 8. Keep the reps crisp.';
        accessory_sets := 3;
        accessory_reps := '8';
        accessory_rest := 75;
        accessory_notes := 'RPE 8. Stop with 2 reps left.';
      else
        variation_sets := 2;
        variation_reps := '4';
        variation_notes := 'RPE 7. Do not grind.';
        accessory_sets := 2;
        accessory_reps := '8';
        accessory_rest := 75;
        accessory_notes := 'RPE 7. Easy, clean reps only.';
      end if;

      for slot_row in
        select * from (values
          (5, 8, 'Squat', 2, 'Box Squat', true),
          (5, 8, 'Squat', 3, 'Pause Leg Press', false),
          (5, 8, 'Squat', 4, 'Machine Lying Leg Curl', false),
          (5, 8, 'Squat', 5, 'Cable Glute Kickback', false),
          (5, 8, 'Squat', 6, 'Cable Seated Row', false),
          (5, 8, 'Squat', 7, 'Copenhagen Plank', false),
          (5, 8, 'Bench', 2, 'SPOTO Press', true),
          (5, 8, 'Bench', 3, 'Cable Kneeling Single Arm Lat Pulldown', false),
          (5, 8, 'Bench', 4, 'Dumbbell Bent Over Row', false),
          (5, 8, 'Bench', 5, 'Cross Cable Tricep Extension', false),
          (5, 8, 'Bench', 6, 'Cable Lateral Raise', false),
          (5, 8, 'Bench', 7, 'Pallof Hold w/Cable', false),
          (5, 8, 'Deadlift', 2, 'Tempo Deadlift', true),
          (5, 8, 'Deadlift', 3, 'Dumbbell Romanian Deadlift', false),
          (5, 8, 'Deadlift', 4, 'Feet Elevated Glute Bridge', false),
          (5, 8, 'Deadlift', 5, 'Lat Pulldown with V-Bar', false),
          (5, 8, 'Deadlift', 6, 'Cable Bent Over Row', false),
          (5, 8, 'Deadlift', 7, 'Dumbbell Bulgarian Split Squat', false),
          (5, 8, 'Bench volume', 2, 'Dumbbell Bench Press', true),
          (5, 8, 'Bench volume', 3, 'Dumbbell Seated Shoulder Press', false),
          (5, 8, 'Bench volume', 4, 'Incline Skull Crusher', false),
          (5, 8, 'Bench volume', 5, 'Banded Straight-Arm Lat Pulldown', false),
          (5, 8, 'Bench volume', 6, 'Kneeling Cable Face Pull', false),
          (5, 8, 'Bench volume', 7, 'Decline Crunch', false),
          (9, 11, 'Squat', 2, 'Pause Squat', true),
          (9, 11, 'Squat', 3, 'Machine Seated Leg Extension', false),
          (9, 11, 'Squat', 4, 'Cable Lying Leg Curl', false),
          (9, 11, 'Squat', 5, 'Glute Bridge', false),
          (9, 11, 'Squat', 6, 'Aipa Row', false),
          (9, 11, 'Squat', 7, 'High Plank', false),
          (9, 11, 'Bench', 2, 'Pause Bench Press', true),
          (9, 11, 'Bench', 3, 'Chin Up', false),
          (9, 11, 'Bench', 4, 'Dumbbell Bentover Row', false),
          (9, 11, 'Bench', 5, 'Horizontal Tricep Ext', false),
          (9, 11, 'Bench', 6, 'Full Range Lateral Raise', false),
          (9, 11, 'Bench', 7, 'Band Dead Bug', false),
          (9, 11, 'Deadlift', 2, 'Pause Deadlift', true),
          (9, 11, 'Deadlift', 3, 'Eccentric Romanian Deadlift', false),
          (9, 11, 'Deadlift', 4, '1.5 Barbell Hip Thrust', false),
          (9, 11, 'Deadlift', 5, 'Band Straight Arm Pulldown', false),
          (9, 11, 'Deadlift', 6, 'Cable Standing Close Grip Row', false),
          (9, 11, 'Deadlift', 7, 'Curtsey Lunge', false),
          (9, 11, 'Bench volume', 2, 'Close Grip Larsen Press', true),
          (9, 11, 'Bench volume', 3, 'Machine Seated Shoulder Press', false),
          (9, 11, 'Bench volume', 4, 'Dual Tricep Kickback', false),
          (9, 11, 'Bench volume', 5, 'Banded Lat Pulldown', false),
          (9, 11, 'Bench volume', 6, 'Low to High Face Pull', false),
          (9, 11, 'Bench volume', 7, 'Tabletop Crunch', false)
        ) as slots(week_from, week_to, workout_name, slot_order, exercise_name, is_variation)
        where workout_row.week_number between week_from and week_to
          and workout_row.name = workout_name
        order by slot_order
      loop
        select id into next_exercise_id
        from exercises
        where scope = program_row.scope
          and lower(name) = lower(slot_row.exercise_name)
          and video_url is not null and video_url <> ''
        order by id limit 1;
        if next_exercise_id is null then
          raise exception 'Missing demo exercise: %', slot_row.exercise_name;
        end if;
        if not exists (
          select 1 from workout_exercises
          where workout_id = workout_row.id and exercise_id = next_exercise_id
        ) then
          select coalesce(max(sort_order), 1) into next_sort
          from workout_exercises where workout_id = workout_row.id;
          insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, rest_seconds, notes)
          values (
            md5(workout_row.id::text || '-rot-' || slot_row.slot_order::text)::uuid,
            workout_row.id,
            next_exercise_id,
            next_sort + 1,
            case when slot_row.is_variation then variation_sets else accessory_sets end,
            case when slot_row.is_variation then variation_reps else accessory_reps end,
            '',
            case when slot_row.is_variation then 120 else accessory_rest end,
            case when slot_row.is_variation then variation_notes else accessory_notes end
          );
        end if;
      end loop;
    end loop;
  end loop;
end $$;
