import { randomUUID } from "node:crypto";
import { badRequest, json, notFound, type Viewer } from "@/lib/auth";
import { sql, sqlOne } from "@/lib/db";
import { addDays, dateOnly, startOfWeek, studioToday } from "@/lib/dates";
import { trainerCanSeeClient } from "@/lib/client-access";
import { competitionPlan, epleyOneRm, liftFromName, workingWeight, warmupSets, percentFromLoad } from "@/lib/powerlifting";
import { weightInPounds } from "@/lib/lift-weight";

type ClientRow = { id: string; name: string; assigned_trainer_id: string | null; program_id: string | null };

async function clientFor(viewer: Viewer, clientId: string) {
  const client = await sqlOne<ClientRow>(
    "select id, name, assigned_trainer_id, program_id from clients where id = $1 and scope = $2",
    [clientId, viewer.scope],
  );
  if (!client) return null;
  if (viewer.kind === "client" && viewer.clientId !== client.id) return null;
  if (viewer.kind === "trainer" && !(await trainerCanSeeClient(viewer, client))) return null;
  return client;
}

function requestedClientId(viewer: Viewer, url: URL, body?: Record<string, unknown>) {
  if (viewer.kind === "client") return viewer.clientId ?? "";
  return String(body?.client_id ?? url.searchParams.get("clientId") ?? "");
}

export async function listGoals(viewer: Viewer, url: URL) {
  const clientId = requestedClientId(viewer, url);
  const client = await clientFor(viewer, clientId);
  if (!client) return notFound("Client not found");
  const goals = await sql<Record<string, unknown>>(
    "select * from client_goals where client_id = $1 order by ends_on, created_at",
    [client.id],
  );
  const withProgress = [];
  for (const goal of goals) {
    withProgress.push({ ...goal, ends_on: dateOnly(goal.ends_on), progress: await goalProgress(client.id, goal) });
  }
  return json(withProgress);
}

export async function saveGoal(viewer: Viewer, body: Record<string, unknown>, goalId?: string) {
  const clientId = requestedClientId(viewer, new URL("http://local"), body);
  const client = await clientFor(viewer, clientId);
  if (!client) return notFound("Client not found");
  const kind = String(body.kind ?? "custom");
  const title = String(body.title ?? "").trim();
  const endsOn = String(body.ends_on ?? "");
  if (!title || !/^\d{4}-\d{2}-\d{2}$/.test(endsOn)) return badRequest("Add a goal and an end date");
  const values = [
    kind,
    title,
    String(body.exercise_name ?? ""),
    body.target_value === "" || body.target_value == null ? null : Number(body.target_value),
    body.target_reps === "" || body.target_reps == null ? null : Number(body.target_reps),
    String(body.unit ?? ""),
    endsOn,
  ];
  if (goalId) {
    await sql(
      `update client_goals set kind=$1, title=$2, exercise_name=$3, target_value=$4, target_reps=$5, unit=$6, ends_on=$7
       where id=$8 and client_id=$9`,
      [...values, goalId, client.id],
    );
    return json({ ok: true });
  }
  const id = randomUUID();
  await sql(
    `insert into client_goals (id, client_id, kind, title, exercise_name, target_value, target_reps, unit, ends_on, created_by)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
    [id, client.id, ...values, viewer.kind],
  );
  return json({ id });
}

export async function deleteGoal(viewer: Viewer, goalId: string) {
  const goal = await sqlOne<{ client_id: string }>("select client_id from client_goals where id = $1", [goalId]);
  if (!goal || !(await clientFor(viewer, goal.client_id))) return notFound("Goal not found");
  await sql("delete from client_goals where id = $1", [goalId]);
  return json({ ok: true });
}

async function goalProgress(clientId: string, goal: Record<string, unknown>) {
  const kind = String(goal.kind);
  const target = goal.target_value == null ? null : Number(goal.target_value);
  if (kind === "strength") {
    const row = await sqlOne<{ weight: string | null; weight_unit: string | null; reps: number | null }>(
      `select sl.weight, sl.weight_unit, sl.reps
       from set_logs sl
       join workout_sessions s on s.id = sl.session_id
       join workout_exercises we on we.id = sl.workout_exercise_id
       join exercises e on e.id = we.exercise_id
       where s.client_id = $1 and lower(e.name) = lower($2) and s.status = 'completed'
       order by coalesce(s.completed_at, s.started_at) desc
       limit 1`,
      [clientId, String(goal.exercise_name || goal.title)],
    );
    const current = weightInPounds(row?.weight, row?.weight_unit);
    return {
      current,
      current_label: current == null ? "No log yet" : `${row?.reps ?? "—"} reps at ${current} lb`,
      percent: target && current ? Math.min(100, Math.round((current / target) * 100)) : 0,
    };
  }
  const column = kind === "body_weight" ? "weight" : kind === "body_fat" ? "body_fat_pct" : null;
  if (column) {
    const row = await sqlOne<Record<string, unknown>>(
      `select ${column} as value from body_stats where client_id = $1 and ${column} is not null order by logged_on desc limit 1`,
      [clientId],
    ).catch(() => null);
    const current = row?.value == null ? null : Number(row.value);
    return progressPair(current, target, kind === "body_weight" || kind === "body_fat");
  }
  return { current: null, current_label: "Tracked against the end date", percent: 0 };
}

function progressPair(current: number | null, target: number | null, lowerIsBetter: boolean) {
  if (current == null || !target) return { current, current_label: current == null ? "No measurement yet" : String(current), percent: 0 };
  const percent = lowerIsBetter
    ? Math.min(100, Math.round((target / current) * 100))
    : Math.min(100, Math.round((current / target) * 100));
  return { current, current_label: String(current), percent };
}

export async function exerciseHistory(viewer: Viewer, url: URL) {
  const clientId = requestedClientId(viewer, url);
  const client = await clientFor(viewer, clientId);
  if (!client) return notFound("Client not found");
  const exerciseId = url.searchParams.get("exerciseId") ?? "";
  const name = url.searchParams.get("name") ?? "";
  const rows = await sql<Record<string, unknown>>(
    `select s.id as session_id, coalesce(s.completed_at, s.started_at) as logged_at,
            sl.set_number, sl.reps, sl.weight, sl.weight_unit, sl.duration_seconds, sl.speed, sl.resistance,
            e.tracking
     from set_logs sl
     join workout_sessions s on s.id = sl.session_id
     join workout_exercises we on we.id = sl.workout_exercise_id
     join exercises e on e.id = we.exercise_id
     where s.client_id = $1
       and s.status in ('completed', 'closed')
       and (($2 <> '' and e.id::text = $2) or lower(e.name) = lower($3))
     order by coalesce(s.completed_at, s.started_at) desc, sl.set_number`,
    [client.id, exerciseId, name],
  );
  const sessions: Record<string, { logged_on: string; tracking: string; sets: Record<string, unknown>[] }> = {};
  for (const row of rows) {
    const id = String(row.session_id);
    sessions[id] ??= {
      logged_on: dateOnly(row.logged_at) || String(row.logged_at).slice(0, 10),
      tracking: String(row.tracking ?? "strength"),
      sets: [],
    };
    sessions[id].sets.push(row);
  }
  return json(Object.values(sessions));
}

export async function scheduleGlance(viewer: Viewer, clientId: string) {
  if (viewer.kind !== "trainer") return json({ error: "Coach access required" }, 403);
  const client = await clientFor(viewer, clientId);
  if (!client) return notFound("Client not found");
  const start = studioToday();
  const days = [];
  for (let offset = 0; offset < 7; offset += 1) {
    const date = addDays(start, offset);
    days.push({ date });
  }
  return json({ client_id: client.id, name: client.name, start, days });
}

export async function saveCheckInReview(viewer: Viewer, body: Record<string, unknown>) {
  if (viewer.kind !== "trainer") return json({ error: "Coach access required" }, 403);
  const clientId = String(body.client_id ?? "");
  const client = await clientFor(viewer, clientId);
  if (!client) return notFound("Client not found");
  const seriesId = String(body.series_id ?? "");
  const scheduledOn = String(body.scheduled_on ?? "");
  if (!seriesId || !scheduledOn) return badRequest("Choose a check-in");
  await sql(
    `insert into check_in_reviews (id, client_id, series_id, scheduled_on, done, notes, reviewed_by, updated_at)
     values ($1,$2,$3,$4,$5,$6,$7, now())
     on conflict (series_id, scheduled_on) do update set
       done = excluded.done, notes = excluded.notes, reviewed_by = excluded.reviewed_by, updated_at = now()`,
    [randomUUID(), client.id, seriesId, scheduledOn, Boolean(body.done), String(body.notes ?? ""), viewer.name],
  );
  return json({ ok: true });
}

export async function checkInNoteHistory(viewer: Viewer, url: URL) {
  if (viewer.kind !== "trainer") return json({ error: "Coach access required" }, 403);
  const clientId = requestedClientId(viewer, url);
  const client = await clientFor(viewer, clientId);
  if (!client) return notFound("Client not found");
  const rows = await sql(
    `select r.*, s.title
     from check_in_reviews r
     join check_in_series s on s.id = r.series_id
     where r.client_id = $1 and btrim(r.notes) <> ''
     order by r.scheduled_on desc, r.updated_at desc`,
    [client.id],
  );
  return json(rows.map((row) => ({ ...row, scheduled_on: dateOnly((row as { scheduled_on: unknown }).scheduled_on) })));
}

export async function listHabitLibrary(viewer: Viewer) {
  return json(await sql("select id, name, target, notes from habit_library where scope = $1 order by name", [viewer.scope]));
}

export async function rememberHabit(scope: string, name: string, target = "", notes = "") {
  const trimmed = name.trim();
  if (!trimmed) return;
  await sql(
    `insert into habit_library (id, scope, name, target, notes)
     values ($1,$2,$3,$4,$5)
     on conflict (scope, lower(name)) do update set target = excluded.target, notes = excluded.notes`,
    [randomUUID(), scope, trimmed, target, notes],
  ).catch(async () => {
    const existing = await sqlOne<{ id: string }>(
      "select id from habit_library where scope = $1 and lower(name) = lower($2)",
      [scope, trimmed],
    );
    if (!existing) {
      await sql("insert into habit_library (id, scope, name, target, notes) values ($1,$2,$3,$4,$5)", [
        randomUUID(), scope, trimmed, target, notes,
      ]);
    }
  });
}

export async function listSubscriptions(viewer: Viewer, url: URL) {
  const clientId = requestedClientId(viewer, url);
  const client = await clientFor(viewer, clientId);
  if (!client) return notFound("Client not found");
  const rows = await sql(
    `select s.*, p.name
     from client_program_subscriptions s
     join programs p on p.id = s.program_id
     where s.client_id = $1
     order by s.starts_on`,
    [client.id],
  );
  const today = studioToday();
  const ending = rows.filter((row) => {
    const ends = dateOnly((row as { ends_on: unknown }).ends_on);
    const days = Math.round((Date.parse(`${ends}T12:00:00Z`) - Date.parse(`${today}T12:00:00Z`)) / 86400000);
    return days >= 0 && days <= 7;
  });
  const upcoming = rows.some((row) => dateOnly((row as { starts_on: unknown }).starts_on) > today);
  return json({
    subscriptions: rows.map((row) => ({
      ...row,
      starts_on: dateOnly((row as { starts_on: unknown }).starts_on),
      ends_on: dateOnly((row as { ends_on: unknown }).ends_on),
    })),
    ending_soon: ending.length > 0 && !upcoming,
  });
}

export async function subscribeClient(viewer: Viewer, programId: string, body: Record<string, unknown>) {
  if (viewer.kind !== "trainer") return json({ error: "Coach access required" }, 403);
  const client = await clientFor(viewer, String(body.client_id ?? ""));
  if (!client) return notFound("Client not found");
  const source = await sqlOne<{ id: string; name: string; duration_weeks: number; program_kind: string }>(
    "select id, name, duration_weeks, program_kind from programs where id = $1 and scope = $2",
    [programId, viewer.scope],
  );
  if (!source) return notFound("Program not found");
  const startsOn = String(body.starts_on || studioToday());
  const endsOn = subscriptionEnd(startsOn, body, source.duration_weeks || 4);
  const overlap = await sqlOne<{ name: string }>(
    `select p.name from client_program_subscriptions s
     join programs p on p.id = s.program_id
     where s.client_id = $1 and s.starts_on <= $3::date and s.ends_on >= $2::date
     limit 1`,
    [client.id, startsOn, endsOn],
  );
  if (overlap && body.confirm_overlap !== true) {
    return json({ warning: `This overlaps ${overlap.name}. Subscribe anyway?`, overlap: true }, 409);
  }
  const assignedId = source.program_kind === "client" ? source.id : await copyProgramForClient(source.id, viewer.scope);
  await sql(
    `insert into client_program_subscriptions (id, client_id, program_id, source_program_id, starts_on, ends_on)
     values ($1,$2,$3,$4,$5,$6)`,
    [randomUUID(), client.id, assignedId, source.id, startsOn, endsOn],
  );
  if (!client.program_id) {
    await sql("update clients set program_id = $1, current_week = 1 where id = $2", [assignedId, client.id]);
  }
  await applyProgramHabits(client.id, assignedId, startsOn, endsOn);
  return json({ ok: true, program_id: assignedId, starts_on: startsOn, ends_on: endsOn });
}

function subscriptionEnd(startsOn: string, body: Record<string, unknown>, defaultWeeks: number) {
  if (body.ends_on) return String(body.ends_on);
  const amount = Number(body.length) || defaultWeeks || 4;
  const unit = String(body.length_unit || "weeks");
  if (unit === "months") {
    const date = new Date(`${startsOn}T12:00:00Z`);
    date.setUTCMonth(date.getUTCMonth() + amount);
    date.setUTCDate(date.getUTCDate() - 1);
    return date.toISOString().slice(0, 10);
  }
  const weeks = unit === "weeks" ? amount : defaultWeeks;
  return addDays(startsOn, weeks * 7 - 1);
}

async function copyProgramForClient(programId: string, scope: string) {
  const source = await sqlOne<Record<string, unknown>>("select * from programs where id = $1 and scope = $2", [programId, scope]);
  if (!source) throw new Error("Program not found");
  const id = randomUUID();
  await sql(
    `insert into programs (id, scope, name, description, days_per_week, duration_weeks, location, is_premade, price_monthly_cents, price_yearly_cents, program_kind)
     values ($1,$2,$3,$4,$5,$6,$7,false,0,0,'client')`,
    [id, scope, source.name, source.description, source.days_per_week, source.duration_weeks, source.location ?? "studio"],
  );
  const phases = await sql<Record<string, unknown>>("select * from program_phases where program_id = $1 order by sort_order", [programId]);
  const phaseMap = new Map<string, string>();
  for (const phase of phases) {
    const next = randomUUID();
    phaseMap.set(String(phase.id), next);
    await sql(
      `insert into program_phases (id, program_id, name, phase_number, duration_weeks, sort_order, note, starts_on, ends_on)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [next, id, phase.name, phase.phase_number, phase.duration_weeks, phase.sort_order, phase.note, phase.starts_on ?? null, phase.ends_on ?? null],
    );
  }
  if (source.current_phase_id) {
    await sql("update programs set current_phase_id = $1 where id = $2", [phaseMap.get(String(source.current_phase_id)) ?? null, id]);
  }
  const workouts = await sql<Record<string, unknown>>("select * from workouts where program_id = $1", [programId]);
  for (const workout of workouts) {
    const workoutId = randomUUID();
    await sql(
      `insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [workoutId, id, workout.phase_id ? phaseMap.get(String(workout.phase_id)) ?? null : null, workout.week_number, workout.day_number, workout.weekday, workout.name, workout.focus, workout.est_duration_min, workout.instruction ?? ""],
    );
    const moves = await sql<Record<string, unknown>>("select * from workout_exercises where workout_id = $1 order by sort_order", [workout.id]);
    for (const move of moves) {
      await sql(
        `insert into workout_exercises (id, workout_id, exercise_id, sort_order, sets, reps, target_load, target_rpe, rest_seconds, notes, group_tag, main_lift)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
        [randomUUID(), workoutId, move.exercise_id, move.sort_order, move.sets, move.reps, move.target_load ?? "", move.target_rpe ?? "", move.rest_seconds, move.notes ?? "", move.group_tag ?? null, move.main_lift ?? null],
      );
    }
  }
  const habits = await sql<Record<string, unknown>>("select * from program_habits where program_id = $1", [programId]);
  for (const habit of habits) {
    await sql("insert into program_habits (id, program_id, name, target, notes, week_number, weekday) values ($1,$2,$3,$4,$5,$6,$7)", [
      randomUUID(), id, habit.name, habit.target ?? "", habit.notes ?? "", habit.week_number ?? null, habit.weekday ?? null,
    ]);
  }
  return id;
}

async function applyProgramHabits(clientId: string, programId: string, startsOn: string, endsOn: string) {
  const habits = await sql<{ name: string; target: string; notes: string; week_number: number | null; weekday: number | null }>(
    "select name, target, notes, week_number, weekday from program_habits where program_id = $1",
    [programId],
  );
  for (const habit of habits) {
    const exists = await sqlOne<{ id: string }>(
      "select id from habits where client_id = $1 and lower(name) = lower($2)",
      [clientId, habit.name],
    );
    if (exists) continue;
    const dated = habit.week_number && habit.weekday
      ? addDays(startOfWeek(startsOn), (Number(habit.week_number) - 1) * 7 + (Number(habit.weekday) - 1))
      : null;
    await sql(
      `insert into habits (id, client_id, name, sort_order, notes, target, starts_on, ends_on, repeat_mode)
       values ($1,$2,$3,99,$4,$5,$6,$7,$8)`,
      [randomUUID(), clientId, habit.name, habit.notes, habit.target, dated ?? startsOn, dated ?? endsOn, dated ? "once" : "daily"],
    );
  }
}

export async function addProgramHabit(viewer: Viewer, programId: string, body: Record<string, unknown>) {
  if (viewer.kind !== "trainer") return json({ error: "Coach access required" }, 403);
  const name = String(body.name ?? "").trim();
  if (!name) return badRequest("Habit name is required");
  await rememberHabit(viewer.scope, name, String(body.target ?? ""), String(body.notes ?? ""));
  await sql("insert into program_habits (id, program_id, name, target, notes) values ($1,$2,$3,$4,$5)", [
    randomUUID(), programId, name, String(body.target ?? ""), String(body.notes ?? ""),
  ]);
  return json({ ok: true });
}

export async function listProgramHabits(viewer: Viewer, programId: string) {
  if (viewer.kind !== "trainer") return json({ error: "Coach access required" }, 403);
  return json(await sql("select * from program_habits where program_id = $1 order by name", [programId]));
}

const POWERLIFTING_PROGRAM = "Powerlifting meet prep";

async function clientOnPowerlifting(clientId: string) {
  const today = studioToday();
  return sqlOne<{ id: string }>(
    `select p.id
     from programs p
     where p.name = $2
       and (
         p.id = (select program_id from clients where id = $1)
         or exists (
           select 1 from client_program_subscriptions s
           where s.client_id = $1
             and (s.program_id = p.id or s.source_program_id = p.id)
             and s.starts_on <= $3::date
             and s.ends_on >= $3::date
         )
       )
     limit 1`,
    [clientId, POWERLIFTING_PROGRAM, today],
  );
}

async function powerliftingWorkout(clientId: string, workoutId: string) {
  if (!workoutId) return null;
  return sqlOne<{ id: string }>(
    `select w.id
     from workouts w
     join programs p on p.id = w.program_id
     where w.id = $2
       and p.name = $3
       and (
         w.program_id = (select program_id from clients where id = $1)
         or exists (
           select 1 from client_program_subscriptions s
           where s.client_id = $1
             and (s.program_id = w.program_id or s.source_program_id = w.program_id)
             and s.starts_on <= $4::date
             and s.ends_on >= $4::date
         )
       )
     limit 1`,
    [clientId, workoutId, POWERLIFTING_PROGRAM, studioToday()],
  );
}

export async function saveLiftMax(viewer: Viewer, body: Record<string, unknown>) {
  const client = await clientFor(viewer, requestedClientId(viewer, new URL("http://local"), body));
  if (!client) return notFound("Client not found");
  if (!(await clientOnPowerlifting(client.id))) return json({ error: "Meet lifts are only for the powerlifting program" }, 403);
  const lift = String(body.lift ?? "");
  const unit = String(body.unit ?? "lb");
  const amount = Number(body.one_rm);
  if (!["squat", "bench", "deadlift"].includes(lift) || !(amount > 0)) return badRequest("Enter squat, bench, or deadlift and a 1RM");
  const pounds = unit === "kg" ? amount * 2.2046226218 : amount;
  await sql(
    `insert into client_lift_maxes (client_id, lift, one_rm_lb, source, updated_at)
     values ($1,$2,$3,'logged', now())
     on conflict (client_id, lift) do update set one_rm_lb = excluded.one_rm_lb, source = 'logged', updated_at = now()`,
    [client.id, lift, pounds],
  );
  return json({ ok: true });
}

export async function liftGuidance(viewer: Viewer, url: URL) {
  const client = await clientFor(viewer, requestedClientId(viewer, url));
  if (!client) return notFound("Client not found");
  const workoutId = url.searchParams.get("workoutId") ?? "";
  if (!(await clientOnPowerlifting(client.id)) || !(await powerliftingWorkout(client.id, workoutId))) {
    return json({ enabled: false, maxes: [], suggestions: [], competition: null });
  }
  await refreshLiftEstimates(client.id);
  const maxes = await sql<{ lift: string; one_rm_lb: number; source: string }>(
    "select lift, one_rm_lb, source from client_lift_maxes where client_id = $1",
    [client.id],
  );
  const moves = workoutId
    ? await sql<{ exercise_name: string; target_load: string; main_lift: string | null; reps: string }>(
        `select e.name as exercise_name, we.target_load, we.main_lift, we.reps
         from workout_exercises we join exercises e on e.id = we.exercise_id
         where we.workout_id = $1 order by we.sort_order`,
        [workoutId],
      )
    : [];
  const suggestions = moves.flatMap((move) => {
    const lift = (move.main_lift as "squat" | "bench" | "deadlift" | null) || liftFromName(move.exercise_name);
    const max = maxes.find((row) => row.lift === lift);
    const percent = percentFromLoad(move.target_load);
    if (!lift || !max || !percent) return [];
    const working = workingWeight(Number(max.one_rm_lb), percent);
    return [{ exercise_name: move.exercise_name, lift, percent, reps: move.reps, working, warmups: warmupSets(working.lb) }];
  });
  const meetSoon = await sqlOne<{ id: string }>(
    `select w.id from client_program_subscriptions s
     join workouts w on w.program_id = s.program_id
     where s.client_id = $1 and w.name = 'Competition'
       and s.starts_on + ((w.week_number - 1) * 7) <= ($2::date + 7)
       and s.ends_on >= $2::date
     limit 1`,
    [client.id, studioToday()],
  );
  return json({
    enabled: true,
    maxes: maxes.map((row) => ({ ...row, one_rm: workingWeight(Number(row.one_rm_lb), 100) })),
    suggestions,
    competition: meetSoon
      ? Object.fromEntries(maxes.map((row) => [row.lift, competitionPlan(Number(row.one_rm_lb))]))
      : null,
  });
}

async function refreshLiftEstimates(clientId: string) {
  const sub = await sqlOne<{ starts_on: string }>(
    `select s.starts_on from client_program_subscriptions s
     join programs p on p.id = s.program_id
     where s.client_id = $1 and p.duration_weeks >= 13
     order by s.starts_on desc limit 1`,
    [clientId],
  );
  if (!sub) return;
  const start = dateOnly(sub.starts_on);
  const elapsed = Math.floor((Date.parse(`${studioToday()}T12:00:00Z`) - Date.parse(`${start}T12:00:00Z`)) / 86400000);
  const block = Math.floor(elapsed / 28);
  if (block < 1) return;
  for (const lift of ["squat", "bench", "deadlift"] as const) {
    const current = await sqlOne<{ source: string; updated_at: string }>(
      "select source, updated_at from client_lift_maxes where client_id = $1 and lift = $2",
      [clientId, lift],
    );
    if (current?.source === `block-${block}`) continue;
    const logs = await sql<{ weight: string; weight_unit: string; reps: number }>(
      `select sl.weight, sl.weight_unit, sl.reps
       from set_logs sl
       join workout_sessions s on s.id = sl.session_id
       join workout_exercises we on we.id = sl.workout_exercise_id
       join exercises e on e.id = we.exercise_id
       where s.client_id = $1 and s.status = 'completed' and we.main_lift = $2
         and coalesce(s.completed_at, s.started_at) >= ($3::date + ($4::int * 28))`,
      [clientId, lift, start, block - 1],
    );
    let best = 0;
    for (const log of logs) {
      const pounds = weightInPounds(log.weight, log.weight_unit);
      const estimate = pounds == null ? null : epleyOneRm(pounds, Number(log.reps));
      if (estimate && estimate > best) best = estimate;
    }
    if (best > 0) {
      await sql(
        `insert into client_lift_maxes (client_id, lift, one_rm_lb, source, updated_at)
         values ($1,$2,$3,$4, now())
         on conflict (client_id, lift) do update set one_rm_lb = excluded.one_rm_lb, source = excluded.source, updated_at = now()`,
        [clientId, lift, best, `block-${block}`],
      );
    }
  }
}

export async function activeSession(clientId: string) {
  return sqlOne<{ id: string; workout_id: string; workout_name: string }>(
    `select s.id, s.workout_id, w.name as workout_name
     from workout_sessions s
     join workouts w on w.id = s.workout_id
     where s.client_id = $1 and s.status = 'in_progress'
     order by s.started_at desc
     limit 1`,
    [clientId],
  );
}

export async function subscribedProgramIds(clientId: string, date: string) {
  return sql<{ program_id: string; starts_on: string; ends_on: string }>(
    `select program_id, starts_on, ends_on from client_program_subscriptions
     where client_id = $1 and starts_on <= $2::date and ends_on >= $2::date`,
    [clientId, date],
  );
}
