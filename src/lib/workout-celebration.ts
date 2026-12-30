import { sql } from "@/lib/db";
import { samePerformedMove, type PerformedMove } from "@/lib/lift-history";
import { inferWeightUnit, numericLiftWeight, weightInPounds, type WeightUnit } from "@/lib/lift-weight";

export type CelebrationItem = {
  kind: "weight_pr" | "weight_up" | "volume_pr" | "volume_up" | "workout_volume";
  text: string;
};

export type WorkoutCelebration = {
  improved: boolean;
  headline: string;
  items: CelebrationItem[];
  completed_count: number;
  milestone: number | null;
};

export type WorkoutMilestones = {
  completed_count: number;
  unlocked: number[];
  next_milestone: number;
};

export function isWorkoutMilestone(count: number) {
  return count === 25 || count === 50 || count === 75 || count === 100 || (count > 100 && count % 50 === 0);
}

export function workoutMilestones(count: number): WorkoutMilestones {
  const unlocked: number[] = [];
  for (const mark of [25, 50, 75, 100]) {
    if (count >= mark) unlocked.push(mark);
  }
  for (let mark = 150; mark <= count; mark += 50) unlocked.push(mark);
  const next = count < 25 ? 25 : count < 50 ? 50 : count < 75 ? 75 : count < 100 ? 100 : Math.floor(count / 50) * 50 + 50;
  return { completed_count: count, unlocked, next_milestone: next };
}

export async function completedWorkoutCount(clientId: string) {
  const row = await sqlOneCount(clientId);
  return row;
}

async function sqlOneCount(clientId: string) {
  const rows = await sql<{ n: string }>(
    `select (
       (select count(*) from workout_sessions where client_id = $1 and status = 'completed')
       + (select count(*) from client_cardio_sessions where client_id = $1 and completed = true and source = 'client')
     )::text as n`,
    [clientId],
  );
  return Number(rows[0]?.n ?? 0);
}

type HistoryRow = {
  session_id: string;
  workout_id: string;
  workout_exercise_id: string;
  weight: string | null;
  weight_unit: string | null;
  reps: number | string | null;
  logged_at: string | Date;
  performed_exercise_id: string | null;
  performed_exercise_name: string;
};

type SessionStats = {
  session_id: string;
  workout_id: string;
  logged_at: number;
  performed: PerformedMove;
  maxWeightLb: number | null;
  maxWeightLabel: string;
  volumeLb: number;
  volumeDisplay: number;
  volumeUnit: WeightUnit | "mixed" | null;
};

function repsOf(value: number | string | null): number | null {
  if (value == null || value === "") return null;
  const reps = Number(value);
  return Number.isFinite(reps) ? reps : null;
}

function timeOf(value: string | Date): number {
  const time = value instanceof Date ? value.getTime() : Date.parse(String(value));
  return Number.isFinite(time) ? time : 0;
}

function formatAmount(value: number, unit: WeightUnit | "mixed" | null): string {
  const rounded = Math.round(value * 10) / 10;
  const label = unit === "kg" ? "kg" : "lb";
  return `${rounded.toLocaleString("en-US")} ${label}`;
}

function volumeLabel(stats: SessionStats): string {
  if (stats.volumeUnit === "kg") return formatAmount(stats.volumeDisplay, "kg");
  return formatAmount(stats.volumeLb, "lb");
}

function addSet(stats: SessionStats, weight: string | null, unit: string | null, reps: number | string | null) {
  const pounds = weightInPounds(weight, unit);
  const count = repsOf(reps);
  if (pounds == null || count == null) return;
  const resolved = inferWeightUnit(weight, unit);
  if (resolved === "other") return;
  const logged = numericLiftWeight(weight);
  if (stats.maxWeightLb == null || pounds > stats.maxWeightLb) {
    stats.maxWeightLb = pounds;
    stats.maxWeightLabel = logged == null ? formatAmount(pounds, "lb") : `${logged} ${resolved}`;
  }
  stats.volumeLb += count * pounds;
  if (stats.volumeUnit == null) stats.volumeUnit = resolved;
  else if (stats.volumeUnit !== resolved) stats.volumeUnit = "mixed";
  if (stats.volumeUnit === "kg" && logged != null) stats.volumeDisplay += count * logged;
  else stats.volumeDisplay = stats.volumeLb;
}

function groupSessions(rows: HistoryRow[]): SessionStats[] {
  const slots = new Map<string, SessionStats>();
  for (const row of rows) {
    const key = `${row.session_id}:${row.workout_exercise_id}`;
    let slot = slots.get(key);
    if (!slot) {
      slot = {
        session_id: row.session_id,
        workout_id: row.workout_id,
        logged_at: timeOf(row.logged_at),
        performed: {
          exercise_id: row.performed_exercise_id,
          exercise_name: row.performed_exercise_name,
        },
        maxWeightLb: null,
        maxWeightLabel: "",
        volumeLb: 0,
        volumeDisplay: 0,
        volumeUnit: null,
      };
      slots.set(key, slot);
    }
    addSet(slot, row.weight, row.weight_unit, row.reps);
  }
  return [...slots.values()];
}

async function sessionLogs(clientId: string, sessionId: string, priorOnly: boolean) {
  return sql<HistoryRow>(
    `select
        sl.session_id,
        s.workout_id,
        sl.workout_exercise_id,
        sl.weight,
        sl.weight_unit,
        sl.reps,
        coalesce(s.completed_at, s.started_at) as logged_at,
        coalesce(sub.substitute_exercise_id, we.exercise_id) as performed_exercise_id,
        coalesce(nullif(sub.substitute_exercise_name, ''), e.name) as performed_exercise_name
     from set_logs sl
     join workout_sessions s on s.id = sl.session_id
     join workout_exercises we on we.id = sl.workout_exercise_id
     join exercises e on e.id = we.exercise_id
     left join session_exercise_substitutions sub
       on sub.session_id = s.id and sub.workout_exercise_id = we.id
     where s.client_id = $1
       and sl.completed = true
       and ${priorOnly ? "s.id <> $2 and s.status = 'completed'" : "s.id = $2"}
     order by coalesce(s.completed_at, s.started_at) desc`,
    [clientId, sessionId],
  );
}

export async function buildWorkoutCelebration(
  clientId: string,
  sessionId: string,
  workoutId: string,
): Promise<WorkoutCelebration> {
  const current = groupSessions(await sessionLogs(clientId, sessionId, false));
  const prior = groupSessions(await sessionLogs(clientId, sessionId, true));
  const items: CelebrationItem[] = [];

  for (const move of current) {
    if (move.maxWeightLb == null && move.volumeLb <= 0) continue;
    const history = prior
      .filter((slot) => samePerformedMove(move.performed, slot.performed))
      .sort((a, b) => b.logged_at - a.logged_at);
    const last = history[0] ?? null;
    const bestSlot = history.reduce<SessionStats | null>((best, slot) => {
      if (slot.maxWeightLb == null) return best;
      return best == null || best.maxWeightLb == null || slot.maxWeightLb > best.maxWeightLb ? slot : best;
    }, null);
    const bestVolume = history.reduce((best, slot) => Math.max(best, slot.volumeLb), 0);
    const bestVolumeSlot = history.find((slot) => slot.volumeLb === bestVolume) ?? null;
    const name = move.performed.exercise_name;

    if (move.maxWeightLb != null && bestSlot?.maxWeightLb != null && move.maxWeightLb > bestSlot.maxWeightLb) {
      items.push({
        kind: "weight_pr",
        text: `New PR: ${name} ${move.maxWeightLabel} (prev best ${bestSlot.maxWeightLabel})`,
      });
    } else if (move.maxWeightLb != null && last?.maxWeightLb != null && move.maxWeightLb > last.maxWeightLb) {
      items.push({
        kind: "weight_up",
        text: `Increased weight: ${name} ${move.maxWeightLabel} (last time ${last.maxWeightLabel})`,
      });
    }

    if (move.volumeLb > 0 && bestVolume > 0 && move.volumeLb > bestVolume) {
      items.push({
        kind: "volume_pr",
        text: `Volume PR: ${name} ${volumeLabel(move)} (prev best ${bestVolumeSlot ? volumeLabel(bestVolumeSlot) : formatAmount(bestVolume, "lb")})`,
      });
    } else if (move.volumeLb > 0 && last && last.volumeLb > 0 && move.volumeLb > last.volumeLb) {
      items.push({
        kind: "volume_up",
        text: `Increased volume: ${name} ${volumeLabel(move)} (last time ${volumeLabel(last)})`,
      });
    }
  }

  const currentWorkoutVolume = current.reduce((sum, slot) => sum + slot.volumeLb, 0);
  const previousWorkout = prior
    .filter((slot) => slot.workout_id === workoutId)
    .sort((a, b) => b.logged_at - a.logged_at)[0];
  if (previousWorkout && currentWorkoutVolume > 0) {
    const previousSlots = prior.filter((slot) => slot.session_id === previousWorkout.session_id);
    const previousVolume = previousSlots.reduce((sum, slot) => sum + slot.volumeLb, 0);
    if (previousVolume > 0 && currentWorkoutVolume > previousVolume) {
      const currentUnits = new Set(current.map((slot) => slot.volumeUnit).filter(Boolean));
      const previousUnits = new Set(previousSlots.map((slot) => slot.volumeUnit).filter(Boolean));
      const currentLabel =
        currentUnits.size === 1 && currentUnits.has("kg")
          ? formatAmount(current.reduce((sum, slot) => sum + slot.volumeDisplay, 0), "kg")
          : formatAmount(currentWorkoutVolume, "lb");
      const previousLabel =
        previousUnits.size === 1 && previousUnits.has("kg")
          ? formatAmount(previousSlots.reduce((sum, slot) => sum + slot.volumeDisplay, 0), "kg")
          : formatAmount(previousVolume, "lb");
      items.push({
        kind: "workout_volume",
        text: `Workout volume up: ${currentLabel} (last time ${previousLabel})`,
      });
    }
  }

  const improved = items.length > 0;
  const completedCount = await completedWorkoutCount(clientId);
  return {
    improved,
    headline: improved ? "Way to go — you crushed it!" : "Way to go, you crushed it today!",
    items,
    completed_count: completedCount,
    milestone: isWorkoutMilestone(completedCount) ? completedCount : null,
  };
}
