import { randomUUID } from "node:crypto";
import { sql, sqlOne } from "./db";
import { parseSetPlan } from "./set-plan";

type Row = Record<string, unknown>;

const cloneLock = globalThis as unknown as { previewClone?: Promise<void> };

export async function ensureScope(scope: "production" | "preview"): Promise<void> {
  if (scope !== "preview") return;
  const existing = await sql<{ id: string }>(
    "select id from coaches where scope = $1 limit 1",
    ["preview"],
  );
  if (existing.length > 0) {
    await ensurePreviewFoodLibrary();
    return;
  }
  cloneLock.previewClone ??= cloneProductionToPreview().finally(() => {
    cloneLock.previewClone = undefined;
  });
  await cloneLock.previewClone;
}

async function ensurePreviewFoodLibrary(): Promise<void> {
  const foods = await sql<Row>("select * from food_library where scope = $1", ["production"]);
  const existing = await sql<{ name: string }>("select name from food_library where scope = $1", [
    "preview",
  ]);
  const have = new Set(existing.map((row) => row.name));
  await sql(
    `update food_library preview
     set fiber = production.fiber,
         sodium_mg = production.sodium_mg,
         sugar = production.sugar,
         saturated_fat = production.saturated_fat,
         cholesterol_mg = production.cholesterol_mg,
         potassium_mg = production.potassium_mg,
         calcium_mg = production.calcium_mg,
         iron_mg = production.iron_mg,
         vitamin_d_mcg = production.vitamin_d_mcg
     from food_library production
     where preview.scope = 'preview'
       and production.scope = 'production'
       and preview.name = production.name
       and preview.fiber = 0
       and preview.sodium_mg = 0`,
  );
  for (const row of foods) {
    if (have.has(String(row.name))) continue;
    await sql(
      `insert into food_library (id, scope, name, category, serving_qty, serving_unit, calories, protein, carbs, fats, fiber, sodium_mg, sugar, saturated_fat, cholesterol_mg, potassium_mg, calcium_mg, iron_mg, vitamin_d_mcg, source_url)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20)`,
      [
        randomUUID(),
        "preview",
        row.name,
        row.category,
        row.serving_qty,
        row.serving_unit,
        row.calories,
        row.protein,
        row.carbs,
        row.fats,
        row.fiber ?? 0,
        row.sodium_mg ?? 0,
        row.sugar ?? 0,
        row.saturated_fat ?? 0,
        row.cholesterol_mg ?? 0,
        row.potassium_mg ?? 0,
        row.calcium_mg ?? 0,
        row.iron_mg ?? 0,
        row.vitamin_d_mcg ?? 0,
        row.source_url ?? null,
      ],
    );
  }
}

async function cloneProductionToPreview(): Promise<void> {
  const already = await sql<{ id: string }>(
    "select id from coaches where scope = $1 limit 1",
    ["preview"],
  );
  if (already.length > 0) return;

  const coaches = await sql<Row>("select * from coaches where scope = $1", ["production"]);
  const programs = await sql<Row>("select * from programs where scope = $1", ["production"]);
  const media = await sql<Row>("select * from media where scope = $1", ["production"]);
  const exercises = await sql<Row>("select * from exercises where scope = $1", ["production"]);
  const foods = await sql<Row>("select * from food_library where scope = $1", ["production"]);
  const clients = await sql<Row>("select * from clients where scope = $1", ["production"]);

  const coachMap = new Map<string, string>();
  const programMap = new Map<string, string>();
  const mediaMap = new Map<string, string>();
  const exerciseMap = new Map<string, string>();
  const clientMap = new Map<string, string>();
  const workoutMap = new Map<string, string>();
  const workoutExerciseMap = new Map<string, string>();
  const sessionMap = new Map<string, string>();
  const habitMap = new Map<string, string>();

  for (const row of coaches) {
    const next = randomUUID();
    coachMap.set(String(row.id), next);
    await sql(
      "insert into coaches (id, scope, name, email, title, bio) values ($1,$2,$3,$4,$5,$6)",
      [next, "preview", row.name, row.email, row.title, row.bio],
    );
  }
  for (const row of programs) {
    const next = randomUUID();
    programMap.set(String(row.id), next);
    await sql(
      `insert into programs (id, scope, name, description, days_per_week, duration_weeks, location, is_premade, price_monthly_cents, price_yearly_cents, optional_saturday, program_kind)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
      [
        next,
        "preview",
        row.name,
        row.description,
        row.days_per_week,
        row.duration_weeks,
        row.location,
        row.is_premade,
        row.price_monthly_cents,
        row.price_yearly_cents,
        row.optional_saturday ?? "",
        row.program_kind ?? "master",
      ],
    );
  }
  const phaseMap = new Map<string, string>();
  if (programIdsEarly(programMap).length) {
    const phases = await sql<Row>(
      `select * from program_phases where program_id = any($1::uuid[])`,
      [programIdsEarly(programMap)],
    );
    for (const row of phases) {
      const next = randomUUID();
      phaseMap.set(String(row.id), next);
      await sql(
        `insert into program_phases (id, program_id, name, phase_number, duration_weeks, sort_order, note, starts_on, ends_on)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
        [
          next,
          programMap.get(String(row.program_id)),
          row.name,
          row.phase_number,
          row.duration_weeks,
          row.sort_order,
          row.note,
          row.starts_on ?? null,
          row.ends_on ?? null,
        ],
      );
    }
    for (const row of programs) {
      if (!row.current_phase_id) continue;
      await sql("update programs set current_phase_id = $1 where id = $2", [
        phaseMap.get(String(row.current_phase_id)) ?? null,
        programMap.get(String(row.id)),
      ]);
    }
  }
  for (const row of media) {
    const next = randomUUID();
    mediaMap.set(String(row.id), next);
    await sql(
      "insert into media (id, scope, mime, filename, bytes, created_at, uploaded_by) values ($1,$2,$3,$4,$5,$6,$7)",
      [next, "preview", row.mime, row.filename, row.bytes, row.created_at, row.uploaded_by ?? null],
    );
  }
  for (const row of exercises) {
    const next = randomUUID();
    exerciseMap.set(String(row.id), next);
    await sql(
      `insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url, media_id)
       values ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [
        next,
        "preview",
        row.name,
        row.muscle_group,
        row.equipment,
        row.cues,
        row.video_url,
        row.media_id ? mediaMap.get(String(row.media_id)) ?? null : null,
      ],
    );
  }
  for (const row of foods) {
    await sql(
      `insert into food_library (id, scope, name, category, serving_qty, serving_unit, calories, protein, carbs, fats, fiber, sodium_mg, sugar, saturated_fat, cholesterol_mg, potassium_mg, calcium_mg, iron_mg, vitamin_d_mcg, source_url)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20)`,
      [
        randomUUID(),
        "preview",
        row.name,
        row.category,
        row.serving_qty,
        row.serving_unit,
        row.calories,
        row.protein,
        row.carbs,
        row.fats,
        row.fiber ?? 0,
        row.sodium_mg ?? 0,
        row.sugar ?? 0,
        row.saturated_fat ?? 0,
        row.cholesterol_mg ?? 0,
        row.potassium_mg ?? 0,
        row.calcium_mg ?? 0,
        row.iron_mg ?? 0,
        row.vitamin_d_mcg ?? 0,
        row.source_url ?? null,
      ],
    );
  }
  for (const row of clients) {
    const next = randomUUID();
    clientMap.set(String(row.id), next);
    await sql(
      `insert into clients (id, scope, name, email, coach_id, assigned_trainer_id, membership, program_id, status, calorie_target, protein_target, carb_target, fat_target, notes, start_date, current_week, water_target_oz, nutrition_notes, steps_goal, body_fat_goal, trainerize_id, can_edit_own_macros, macro_variance_mode, macro_variance_value, sodium_limit_mg, sugar_limit_g, saturated_fat_limit_g, cholesterol_limit_mg, potassium_goal_mg, calcium_goal_mg, iron_goal_mg, vitamin_d_goal_mcg)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,$27,$28,$29,$30,$31,$32)`,
      [
        next,
        "preview",
        row.name,
        row.email,
        row.coach_id ? coachMap.get(String(row.coach_id)) ?? null : null,
        row.assigned_trainer_id
          ? (
              await sqlOne<{ id: string }>(
                `select preview.id
                 from trainer_accounts production
                 join trainer_accounts preview
                   on preview.scope = 'preview' and lower(preview.email) = lower(production.email)
                 where production.id = $1`,
                [row.assigned_trainer_id],
              )
            )?.id ?? null
          : null,
        row.membership,
        row.program_id ? programMap.get(String(row.program_id)) ?? null : null,
        row.status,
        row.calorie_target,
        row.protein_target,
        row.carb_target,
        row.fat_target,
        row.notes,
        row.start_date,
        row.current_week,
        row.water_target_oz ?? 0,
        row.nutrition_notes ?? "",
        row.steps_goal ?? null,
        row.body_fat_goal ?? "",
        row.trainerize_id ?? null,
        row.can_edit_own_macros ?? false,
        row.macro_variance_mode ?? "grams",
        row.macro_variance_value ?? 5,
        row.sodium_limit_mg ?? 2300,
        row.sugar_limit_g ?? null,
        row.saturated_fat_limit_g ?? null,
        row.cholesterol_limit_mg ?? null,
        row.potassium_goal_mg ?? null,
        row.calcium_goal_mg ?? null,
        row.iron_goal_mg ?? null,
        row.vitamin_d_goal_mcg ?? null,
      ],
    );
    await sql(
      `update clients set
         phone = $2,
         date_of_birth = $3,
         gender = $4,
         height_cm = $5,
         preferred_units = $6,
         emergency_contact_name = $7,
         emergency_contact_phone = $8,
         fitness_goals = $9,
         health_notes = $10,
         default_macros_json = $11::jsonb
       where id = $1`,
      [
        next,
        row.phone ?? "",
        row.date_of_birth ?? null,
        row.gender ?? "",
        row.height_cm ?? null,
        row.preferred_units ?? "imperial",
        row.emergency_contact_name ?? "",
        row.emergency_contact_phone ?? "",
        row.fitness_goals ?? "",
        row.health_notes ?? "",
        row.default_macros_json ? JSON.stringify(row.default_macros_json) : null,
      ],
    );
  }

  const programIds = [...programMap.keys()];
  if (programIds.length) {
    const workouts = await sql<Row>(
      `select * from workouts where program_id = any($1::uuid[])`,
      [programIds],
    );
    for (const row of workouts) {
      const next = randomUUID();
      workoutMap.set(String(row.id), next);
      await sql(
        `insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
        [
          next,
          programMap.get(String(row.program_id)),
          row.phase_id ? phaseMap.get(String(row.phase_id)) ?? null : null,
          row.week_number,
          row.day_number,
          row.weekday,
          row.name,
          row.focus,
          row.est_duration_min ?? null,
          row.instruction ?? "",
        ],
      );
    }
    const calendar = await sql<Row>(
      `select * from program_calendar where program_id = any($1::uuid[])`,
      [programIds],
    );
    for (const row of calendar) {
      await sql(
        `insert into program_calendar (id, program_id, weekday, label, workout_name)
         values ($1,$2,$3,$4,$5)`,
        [
          randomUUID(),
          programMap.get(String(row.program_id)),
          row.weekday,
          row.label,
          row.workout_name ?? null,
        ],
      );
    }
    const workoutIds = [...workoutMap.keys()];
    if (workoutIds.length) {
      const moves = await sql<Row>(
        `select * from workout_exercises where workout_id = any($1::uuid[])`,
        [workoutIds],
      );
      for (const row of moves) {
        const next = randomUUID();
        workoutExerciseMap.set(String(row.id), next);
        await sql(
          `insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, group_tag, sets_label, rest_label, set_plan)
           values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15::jsonb)`,
          [
            next,
            workoutMap.get(String(row.workout_id)),
            exerciseMap.get(String(row.exercise_id)),
            row.sort_order,
            row.is_finisher,
            row.sets,
            row.reps,
            row.target_load,
            row.target_rpe,
            row.rest_seconds,
            row.notes,
            row.group_tag ?? null,
            row.sets_label ?? "",
            row.rest_label ?? "",
            JSON.stringify(parseSetPlan(row.set_plan)),
          ],
        );
      }
    }
  }

  const clientIds = [...clientMap.keys()];
  if (!clientIds.length) return;

  const accounts = await sql<Row>(
    "select * from client_accounts where scope = $1",
    ["production"],
  );
  for (const row of accounts) {
    const clientId = clientMap.get(String(row.client_id));
    if (!clientId) continue;
    await sql(
      `insert into client_accounts (id, scope, client_id, name, email, password_hash)
       values ($1,$2,$3,$4,$5,null)`,
      [randomUUID(), "preview", clientId, row.name, row.email ?? null],
    );
  }

  const sessions = await sql<Row>(
    `select * from workout_sessions where client_id = any($1::uuid[])`,
    [clientIds],
  );
  for (const row of sessions) {
    const next = randomUUID();
    sessionMap.set(String(row.id), next);
    await sql(
      `insert into workout_sessions (id, client_id, workout_id, started_at, completed_at, status)
       values ($1,$2,$3,$4,$5,$6)`,
      [
        next,
        clientMap.get(String(row.client_id)),
        workoutMap.get(String(row.workout_id)),
        row.started_at,
        row.completed_at,
        row.status,
      ],
    );
  }
  const sessionIds = [...sessionMap.keys()];
  if (sessionIds.length) {
    const logs = await sql<Row>(
      `select * from set_logs where session_id = any($1::uuid[])`,
      [sessionIds],
    );
    for (const row of logs) {
      await sql(
        `insert into set_logs (id, session_id, workout_exercise_id, set_number, weight, weight_unit, reps, completed)
         values ($1,$2,$3,$4,$5,$6,$7,$8)`,
        [
          randomUUID(),
          sessionMap.get(String(row.session_id)),
          workoutExerciseMap.get(String(row.workout_exercise_id)),
          row.set_number,
          row.weight,
          row.weight_unit ?? null,
          row.reps,
          row.completed,
        ],
      );
    }
  }

  const habits = await sql<Row>(`select * from habits where client_id = any($1::uuid[])`, [clientIds]);
  for (const row of habits) {
    const next = randomUUID();
    habitMap.set(String(row.id), next);
    await sql(
      `insert into habits (id, client_id, name, sort_order, notes, target, starts_on, ends_on, repeat_mode, weekdays, interval_days)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
      [
        next,
        clientMap.get(String(row.client_id)),
        row.name,
        row.sort_order,
        row.notes ?? "",
        row.target ?? "",
        row.starts_on ?? null,
        row.ends_on ?? null,
        row.repeat_mode ?? null,
        row.weekdays ?? null,
        row.interval_days ?? null,
      ],
    );
  }
  const habitLogs = await sql<Row>(
    `select * from habit_logs where client_id = any($1::uuid[])`,
    [clientIds],
  );
  for (const row of habitLogs) {
    await sql(
      `insert into habit_logs (id, habit_id, client_id, logged_on, completed) values ($1,$2,$3,$4,$5)`,
      [
        randomUUID(),
        habitMap.get(String(row.habit_id)),
        clientMap.get(String(row.client_id)),
        row.logged_on,
        row.completed,
      ],
    );
  }

  await copySimple("nutrition_logs", clientIds, clientMap, [
    "logged_on",
    "meal_type",
    "food_name",
    "calories",
    "protein",
    "carbs",
    "fats",
    "fiber",
    "sodium_mg",
    "sugar",
    "saturated_fat",
    "cholesterol_mg",
    "potassium_mg",
    "calcium_mg",
    "iron_mg",
    "vitamin_d_mcg",
    "created_at",
    "serving_qty",
    "serving_unit",
    "servings",
    "logged_amount",
    "logged_unit",
    "serving_grams",
    "serving_ml",
    "food_id",
  ]);
  await copySimple("water_logs", clientIds, clientMap, ["logged_on", "ounces"]);
  await copySimple("client_cardio_sessions", clientIds, clientMap, [
    "series_id",
    "scheduled_on",
    "activity",
    "duration_min",
    "distance_mi",
    "notes",
    "actual_duration_min",
    "actual_distance_mi",
    "completed",
    "created_at",
  ]);
  const skips = await sql<Row>(
    `select * from client_workout_skips where client_id = any($1::uuid[])`,
    [clientIds],
  );
  for (const row of skips) {
    const workoutId = workoutMap.get(String(row.workout_id));
    const clientId = clientMap.get(String(row.client_id));
    if (!workoutId || !clientId) continue;
    await sql(
      `insert into client_workout_skips (id, client_id, workout_id, skipped_on) values ($1,$2,$3,$4)`,
      [randomUUID(), clientId, workoutId, row.skipped_on],
    );
  }
  await copySimple("nutrition_day_notes", clientIds, clientMap, ["logged_on", "body", "updated_at"]);
  await copySimple("client_day_targets", clientIds, clientMap, [
    "weekday",
    "day_type",
    "calorie_target",
    "protein_target",
    "carb_target",
    "fat_target",
    "fiber_target",
  ]);
  await copySimple("saved_foods", clientIds, clientMap, [
    "food_name",
    "calories",
    "protein",
    "carbs",
    "fats",
    "fiber",
    "sodium_mg",
    "sugar",
    "saturated_fat",
    "cholesterol_mg",
    "potassium_mg",
    "calcium_mg",
    "iron_mg",
    "vitamin_d_mcg",
  ]);
  await copySimple("body_stats", clientIds, clientMap, [
    "logged_on",
    "weight",
    "body_fat_pct",
    "skeletal_muscle_mass",
    "notes",
    "chest_in",
    "waist_in",
    "belly_button_in",
    "under_belly_button_in",
    "hips_in",
    "upper_thigh_in",
  ]);
  await copySimple("client_custom_measurements", clientIds, clientMap, [
    "logged_on",
    "name",
    "value",
    "unit",
    "created_at",
  ]);
  await copySimple("macro_approval_requests", clientIds, clientMap, [
    "status",
    "requested_note",
    "requested_targets_json",
    "request_type",
    "created_at",
    "resolved_at",
  ]);

  const photos = await sql<Row>(
    `select * from progress_photos where client_id = any($1::uuid[])`,
    [clientIds],
  );
  for (const row of photos) {
    await sql(
      `insert into progress_photos (id, client_id, logged_on, caption, media_id, angle, file_name) values ($1,$2,$3,$4,$5,$6,$7)`,
      [
        randomUUID(),
        clientMap.get(String(row.client_id)),
        row.logged_on,
        row.caption,
        row.media_id ? mediaMap.get(String(row.media_id)) ?? null : null,
        row.angle ?? "",
        row.file_name ?? null,
      ],
    );
  }

  const messages = await sql<Row>(
    `select * from messages where client_id = any($1::uuid[])`,
    [clientIds],
  );
  for (const row of messages) {
    await sql(
      `insert into messages (id, client_id, coach_id, sender_role, sender_name, body, created_at, read_at)
       values ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [
        randomUUID(),
        clientMap.get(String(row.client_id)),
        coachMap.get(String(row.coach_id)),
        row.sender_role,
        row.sender_name,
        row.body,
        row.created_at,
        row.read_at,
      ],
    );
  }
}

function programIdsEarly(programMap: Map<string, string>) {
  return [...programMap.keys()];
}

async function copySimple(
  table: string,
  clientIds: string[],
  clientMap: Map<string, string>,
  cols: string[],
): Promise<void> {
  const rows = await sql<Row>(`select * from ${table} where client_id = any($1::uuid[])`, [clientIds]);
  for (const row of rows) {
    const values = [randomUUID(), clientMap.get(String(row.client_id)), ...cols.map((c) => row[c])];
    const placeholders = values.map((_, i) => `$${i + 1}`).join(",");
    await sql(
      `insert into ${table} (id, client_id, ${cols.join(",")}) values (${placeholders})`,
      values as (string | number | boolean | null)[],
    );
  }
}
