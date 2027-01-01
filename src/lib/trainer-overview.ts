import { json, type Viewer } from "@/lib/auth";
import { isManagerRole } from "@/lib/client-access";
import { checkInInstancesOn, type CheckInException, type CheckInFutureCut, type CheckInSeries } from "@/lib/check-ins";
import { addDays, dateOnly, studioToday, studioWeekday } from "@/lib/dates";
import { sql, sqlOne } from "@/lib/db";
import { numericLiftWeight } from "@/lib/lift-weight";

type OverviewClient = {
  id: string;
  name: string;
  assigned_trainer_id: string | null;
  program_id: string | null;
  days_per_week: number | null;
  status: string;
  password_set: boolean;
};

type AttentionKey = "incomplete" | "missed-check-ins" | "inactive" | "follow-ups" | "personal-bests";

type Activity = {
  id: string;
      kind: "workout" | "check-in" | "measurements" | "pr" | "nutrition" | "message";
  client_id: string;
  client_name: string;
  action: string;
  subject: string;
  at: string;
  href: string;
};

function trainerScope(viewer: Viewer, mineOnly: boolean) {
  const manager = viewer.kind === "trainer" && isManagerRole(viewer.role);
  if (!manager || mineOnly) {
    return {
      sql: "and (c.assigned_trainer_id is null or c.assigned_trainer_id = $2)",
      params: [viewer.sub] as unknown[],
    };
  }
  return { sql: "", params: [] as unknown[] };
}

function pounds(weight: string | null, unit: string | null) {
  const value = numericLiftWeight(weight);
  if (value == null) return null;
  if (unit === "kg") return value * 2.20462;
  if (unit === "lb" || !unit) return value;
  return null;
}

async function visibleClients(viewer: Viewer, mineOnly: boolean) {
  const scope = trainerScope(viewer, mineOnly);
  return sql<OverviewClient>(
    `select c.id, c.name, c.assigned_trainer_id, c.program_id, p.days_per_week, c.status,
            (a.password_hash is not null and a.password_hash <> '') as password_set
     from clients c
     left join programs p on p.id = c.program_id
     left join client_accounts a on a.client_id = c.id and a.scope = c.scope
     where c.scope = $1 and c.status = 'active'
     ${scope.sql}
     order by c.name`,
    [viewer.scope, ...scope.params],
  );
}

async function missedCheckIn(clientId: string, today: string) {
  const series = await sql<CheckInSeries>(
    `select id, client_id, title, instructions, starts_on, ends_on, occurrence_count, repeat_mode, weekdays, interval_days
     from check_in_series where client_id = $1`,
    [clientId],
  );
  if (series.length === 0) return false;
  const ids = series.map((row) => row.id);
  const exceptions = await sql<CheckInException>(
    `select series_id, original_on, scheduled_on from check_in_exceptions where series_id = any($1::uuid[])`,
    [ids],
  );
  const cuts = await sql<CheckInFutureCut>(
    `select series_id, weekday, cut_on from check_in_future_cuts where series_id = any($1::uuid[])`,
    [ids],
  );
  const normalized = series.map((row) => ({
    ...row,
    starts_on: dateOnly(row.starts_on),
    ends_on: row.ends_on ? dateOnly(row.ends_on) : null,
  }));
  const normalizedExceptions = exceptions.map((row) => ({
    ...row,
    original_on: dateOnly(row.original_on),
    scheduled_on: row.scheduled_on ? dateOnly(row.scheduled_on) : null,
  }));
  const normalizedCuts = cuts.map((row) => ({ ...row, cut_on: dateOnly(row.cut_on) }));
  for (let offset = 1; offset <= 28; offset += 1) {
    const date = addDays(today, -offset);
    const instances = checkInInstancesOn(normalized, normalizedExceptions, date, normalizedCuts);
    for (const instance of instances) {
      const submission = await sqlOne<{ id: string }>(
        `select id from check_in_submissions
         where client_id = $1 and series_id = $2 and scheduled_on = $3::date`,
        [clientId, instance.series.id, instance.scheduled_on],
      );
      if (!submission) return true;
    }
  }
  return false;
}

async function lastActivityOn(clientId: string) {
  const row = await sqlOne<{ at: string | null }>(
    `select greatest(
        (select max(s.created_at) from client_sessions s join client_accounts a on a.id = s.client_account_id where a.client_id = $1),
        (select max(completed_at) from workout_sessions where client_id = $1 and status = 'completed'),
        (select max(created_at) from nutrition_logs where client_id = $1),
        (select max(created_at) from check_in_submissions where client_id = $1),
        (select max(created_at) from messages where client_id = $1 and sender_role = 'client')
      )::text as at`,
    [clientId],
  );
  return row?.at ? dateOnly(row.at) : "";
}

async function personalBests(clientIds: string[], since: string) {
  if (clientIds.length === 0) return [] as { client_id: string; exercise_name: string; weight: number; at: string }[];
  const rows = await sql<{
    client_id: string;
    exercise_name: string;
    weight: string | null;
    weight_unit: string | null;
    logged_at: string;
  }>(
    `select ws.client_id, e.name as exercise_name, sl.weight, sl.weight_unit,
            coalesce(ws.completed_at, ws.started_at)::text as logged_at
     from set_logs sl
     join workout_sessions ws on ws.id = sl.session_id
     join workout_exercises we on we.id = sl.workout_exercise_id
     join exercises e on e.id = we.exercise_id
     where ws.client_id = any($1::uuid[])
       and ws.status = 'completed'
       and sl.weight is not null
     order by coalesce(ws.completed_at, ws.started_at), sl.set_number`,
    [clientIds],
  );
  const best = new Map<string, number>();
  const hits: { client_id: string; exercise_name: string; weight: number; at: string }[] = [];
  for (const row of rows) {
    const load = pounds(row.weight, row.weight_unit);
    if (load == null) continue;
    const key = `${row.client_id}:${row.exercise_name.toLowerCase()}`;
    const previous = best.get(key);
    const day = dateOnly(row.logged_at);
    if (previous != null && load > previous && day >= since) {
      hits.push({ client_id: row.client_id, exercise_name: row.exercise_name, weight: load, at: row.logged_at });
    }
    if (previous == null || load > previous) best.set(key, load);
  }
  return hits;
}

async function expectedWorkouts(client: OverviewClient, today: string) {
  if (!client.program_id) return 0;
  let expected = 0;
  for (let offset = 0; offset < 7; offset += 1) {
    const date = addDays(today, -offset);
    const row = await sqlOne<{ workout_name: string | null }>(
      "select workout_name from program_calendar where program_id = $1 and weekday = $2",
      [client.program_id, studioWeekday(date)],
    );
    if (row?.workout_name) expected += 1;
  }
  if (expected > 0) return expected;
  return Number(client.days_per_week ?? 0);
}

export async function getTrainerOverview(viewer: Viewer, url: URL) {
  if (viewer.kind !== "trainer") return json({ error: "Coach access required" }, 403);
  const today = studioToday();
  const mineOnly = url.searchParams.get("scope") === "mine";
  const clients = await visibleClients(viewer, mineOnly);
  const ids = clients.map((client) => client.id);
  const weekAgo = addDays(today, -6);
  const prSince = addDays(today, -6);
  const inactiveBefore = addDays(today, -14);
  const bests = await personalBests(ids, prSince);
  const prClients = new Set(bests.map((row) => row.client_id));

  const attention: Record<AttentionKey, { id: string; name: string; detail: string }[]> = {
    incomplete: [],
    "missed-check-ins": [],
    inactive: [],
    "follow-ups": [],
    "personal-bests": [],
  };
  const nutrition: { id: string; name: string; percent: number }[] = [];
  const workouts: { id: string; name: string; percent: number }[] = [];
  const expiring: { id: string; name: string; detail: string }[] = [];
  const expired: { id: string; name: string; detail: string }[] = [];

  for (const client of clients) {
    if (!client.password_set) attention.incomplete.push({ id: client.id, name: client.name, detail: "Account setup is not finished" });
    if (await missedCheckIn(client.id, today)) {
      attention["missed-check-ins"].push({ id: client.id, name: client.name, detail: "A scheduled check-in was not submitted" });
    }
    const lastActive = await lastActivityOn(client.id);
    if (client.password_set && (!lastActive || lastActive < inactiveBefore)) {
      attention.inactive.push({ id: client.id, name: client.name, detail: lastActive ? `Last activity ${lastActive}` : "No sign-in or log yet" });
    }
    const unread = await sqlOne<{ n: string }>(
      `select count(*)::text as n
       from messages m
       left join message_thread_reads r
         on r.client_id = m.client_id and r.viewer_kind = 'trainer' and r.viewer_id = $2
       where m.client_id = $1 and m.sender_role = 'client'
         and (r.last_read_at is null or m.created_at > r.last_read_at)`,
      [client.id, viewer.sub],
    );
    const openReview = await sqlOne<{ n: string }>(
      `select count(*)::text as n
       from check_in_submissions s
       left join check_in_reviews r on r.series_id = s.series_id and r.scheduled_on = s.scheduled_on
       where s.client_id = $1 and coalesce(r.done, false) = false`,
      [client.id],
    );
    const notice = await sqlOne<{ body: string }>(
      `select body from trainer_client_notices
       where trainer_id = $1 and client_id = $2 and seen_at is null
       order by created_at desc
       limit 1`,
      [viewer.sub, client.id],
    );
    if (Number(unread?.n ?? 0) > 0 || Number(openReview?.n ?? 0) > 0 || notice) {
      attention["follow-ups"].push({
        id: client.id,
        name: client.name,
        detail: notice?.body || (Number(unread?.n ?? 0) > 0 ? "Unread message" : "Check-in waiting for review"),
      });
    }
    if (prClients.has(client.id)) {
      const latest = [...bests].reverse().find((row) => row.client_id === client.id);
      attention["personal-bests"].push({
        id: client.id,
        name: client.name,
        detail: latest ? `${latest.exercise_name} · ${Math.round(latest.weight)} lb` : "New personal best",
      });
    }

    const foodDays = await sqlOne<{ n: string }>(
      `select count(distinct logged_on)::text as n from nutrition_logs
       where client_id = $1 and logged_on >= $2::date and logged_on <= $3::date`,
      [client.id, weekAgo, today],
    );
    nutrition.push({ id: client.id, name: client.name, percent: Math.round((Number(foodDays?.n ?? 0) / 7) * 100) });

    const expected = await expectedWorkouts(client, today);
    if (expected > 0) {
      const done = await sqlOne<{ n: string }>(
        `select count(*)::text as n from workout_sessions
         where client_id = $1 and status = 'completed'
           and coalesce(completed_at, started_at)::date >= $2::date`,
        [client.id, weekAgo],
      );
      workouts.push({ id: client.id, name: client.name, percent: Math.round((Number(done?.n ?? 0) / expected) * 100) });
    }

    const current = await sqlOne<{ ends_on: string; name: string }>(
      `select s.ends_on, p.name
       from client_program_subscriptions s
       join programs p on p.id = s.program_id
       where s.client_id = $1 and s.starts_on <= $2::date and s.ends_on >= $2::date
       order by s.ends_on
       limit 1`,
      [client.id, today],
    );
    const upcoming = await sqlOne<{ id: string }>(
      `select id from client_program_subscriptions where client_id = $1 and starts_on > $2::date limit 1`,
      [client.id, today],
    );
    if (current) {
      const ends = dateOnly(current.ends_on);
      const days = Math.round((Date.parse(`${ends}T12:00:00Z`) - Date.parse(`${today}T12:00:00Z`)) / 86400000);
      if (days >= 0 && days <= 7 && !upcoming) {
        expiring.push({ id: client.id, name: client.name, detail: `${current.name} ends ${ends}` });
      }
    } else {
      const last = await sqlOne<{ ends_on: string; name: string }>(
        `select s.ends_on, p.name
         from client_program_subscriptions s
         join programs p on p.id = s.program_id
         where s.client_id = $1
         order by s.ends_on desc
         limit 1`,
        [client.id],
      );
      if (last && dateOnly(last.ends_on) < today && !upcoming) {
        expired.push({ id: client.id, name: client.name, detail: `${last.name} ended ${dateOnly(last.ends_on)}` });
      }
    }
  }

  const activities = await recentActivities(clients, bests, addDays(today, -30));
  const unreadMessages = attention["follow-ups"].filter((row) => row.detail === "Unread message");
  const unreadCount = await unreadMessageCount(ids, viewer.sub);

  return json({
    today,
    trainer_name: viewer.name,
    manager: viewer.kind === "trainer" && isManagerRole(viewer.role),
    client_count: clients.length,
    attention: {
      incomplete: attention.incomplete,
      missed_check_ins: attention["missed-check-ins"],
      inactive: attention.inactive,
      follow_ups: attention["follow-ups"],
      personal_bests: attention["personal-bests"],
    },
    activities,
    messages: {
      unread: unreadCount,
      clients: unreadMessages,
    },
    nutrition: {
      low: nutrition.filter((row) => row.percent <= 71),
      high: nutrition.filter((row) => row.percent >= 85),
    },
    phases: { expiring, expired },
    workouts: {
      low: workouts.filter((row) => row.percent <= 50),
      high: workouts.filter((row) => row.percent >= 90),
    },
  });
}

async function unreadMessageCount(clientIds: string[], trainerId: string) {
  if (clientIds.length === 0) return 0;
  const row = await sqlOne<{ n: string }>(
    `select count(*)::text as n
     from messages m
     left join message_thread_reads r
       on r.client_id = m.client_id and r.viewer_kind = 'trainer' and r.viewer_id = $2
     where m.client_id = any($1::uuid[]) and m.sender_role = 'client'
       and (r.last_read_at is null or m.created_at > r.last_read_at)`,
    [clientIds, trainerId],
  );
  return Number(row?.n ?? 0);
}

async function recentActivities(
  clients: OverviewClient[],
  bests: { client_id: string; exercise_name: string; weight: number; at: string }[],
  since: string,
) {
  const names = new Map(clients.map((client) => [client.id, client.name]));
  const ids = clients.map((client) => client.id);
  if (ids.length === 0) return [] as Activity[];
  const activities: Activity[] = [];

  const workouts = await sql<{ id: string; client_id: string; name: string; at: string }>(
    `select ws.id, ws.client_id, w.name, coalesce(ws.completed_at, ws.started_at)::text as at
     from workout_sessions ws
     join workouts w on w.id = ws.workout_id
     where ws.client_id = any($1::uuid[]) and ws.status = 'completed'
       and coalesce(ws.completed_at, ws.started_at)::date >= $2::date
     order by coalesce(ws.completed_at, ws.started_at) desc
     limit 40`,
    [ids, since],
  );
  for (const row of workouts) {
    activities.push({
      id: `workout-${row.id}`,
      kind: "workout",
      client_id: row.client_id,
      client_name: names.get(row.client_id) ?? "Client",
      action: "completed",
      subject: row.name,
      at: row.at,
      href: `/coach/clients/${row.client_id}?tab=workouts`,
    });
  }

  const checkIns = await sql<{ id: string; client_id: string; scheduled_on: string; at: string }>(
    `select id, client_id, scheduled_on, created_at::text as at
     from check_in_submissions
     where client_id = any($1::uuid[]) and submitted_on >= $2::date
     order by created_at desc
     limit 40`,
    [ids, since],
  );
  for (const row of checkIns) {
    activities.push({
      id: `checkin-${row.id}`,
      kind: "check-in",
      client_id: row.client_id,
      client_name: names.get(row.client_id) ?? "Client",
      action: "submitted a check-in for",
      subject: dateOnly(row.scheduled_on),
      at: row.at,
      href: `/coach/clients/${row.client_id}?tab=checkins&submission=${row.id}`,
    });
  }

  const measurements = await sql<{ id: string; client_id: string; logged_on: string }>(
    `select id, client_id, logged_on
     from body_stats
     where client_id = any($1::uuid[]) and logged_on >= $2::date
     order by logged_on desc
     limit 40`,
    [ids, since],
  );
  for (const row of measurements) {
    activities.push({
      id: `measurements-${row.id}`,
      kind: "measurements",
      client_id: row.client_id,
      client_name: names.get(row.client_id) ?? "Client",
      action: "logged new measurements for",
      subject: dateOnly(row.logged_on),
      at: `${dateOnly(row.logged_on)}T12:00:00Z`,
      href: `/coach/clients/${row.client_id}?tab=stats`,
    });
  }

  for (const row of bests.filter((item) => dateOnly(item.at) >= since).slice(-40)) {
    activities.push({
      id: `pr-${row.client_id}-${row.exercise_name}-${row.at}`,
      kind: "pr",
      client_id: row.client_id,
      client_name: names.get(row.client_id) ?? "Client",
      action: "set a personal best on",
      subject: `${row.exercise_name} · ${Math.round(row.weight)} lb`,
      at: row.at,
      href: `/coach/clients/${row.client_id}?tab=workouts`,
    });
  }

  const foods = await sql<{ client_id: string; logged_on: string; foods: string; at: string }>(
    `select client_id, logged_on, count(*)::text as foods, max(created_at)::text as at
     from nutrition_logs
     where client_id = any($1::uuid[]) and logged_on >= $2::date
     group by client_id, logged_on
     order by max(created_at) desc
     limit 40`,
    [ids, since],
  );
  for (const row of foods) {
    activities.push({
      id: `food-${row.client_id}-${dateOnly(row.logged_on)}`,
      kind: "nutrition",
      client_id: row.client_id,
      client_name: names.get(row.client_id) ?? "Client",
      action: "logged nutrition for",
      subject: dateOnly(row.logged_on),
      at: row.at,
      href: `/coach/clients/${row.client_id}?tab=food`,
    });
  }

  const notes = await sql<{ id: string; client_id: string; body: string; at: string }>(
    `select id, client_id, body, created_at::text as at
     from messages
     where client_id = any($1::uuid[]) and created_at::date >= $2::date
     order by created_at desc
     limit 40`,
    [ids, since],
  );
  for (const row of notes) {
    activities.push({
      id: `message-${row.id}`,
      kind: "message",
      client_id: row.client_id,
      client_name: names.get(row.client_id) ?? "Client",
      action: "has a message",
      subject: row.body.slice(0, 80),
      at: row.at,
      href: `/coach/messages?client=${row.client_id}`,
    });
  }

  return activities.sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, 60);
}
