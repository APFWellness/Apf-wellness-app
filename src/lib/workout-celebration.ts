import { sql } from "@/lib/db";
import { samePerformedMove, type PerformedMove } from "@/lib/lift-history";
import { numericLiftWeight } from "@/lib/lift-weight";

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
    "select count(*)::text as n from workout_sessions where client_id = $1 and status = 'completed'",
    [clientId],
  );
  return Number(rows[0]?.n ?? 0);
}

type HistoryRow = {
  session_id: string;
  workout_id: string;
  workout_exercise_id: string;
  weight: string | null;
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
  maxWeight: number | null;
  volume: number;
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

function formatLb(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return `${rounded.toLocaleString("en-US")} lb`;
}

function addSet(stats: SessionStats, weight: string | null, reps: number | string | null) {
  const amount = numericLiftWeight(weight);
  const count = repsOf(reps);
  if (amount == null || count == null) return;
  stats.maxWeight = stats.maxWeight == null ? amount : Math.max(stats.maxWeight, amount);
  stats.volume += count * amount;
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
        maxWeight: null,
        volume: 0,
      };
      slots.set(key, slot);
    }
    addSet(slot, row.weight, row.reps);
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
    if (move.maxWeight == null && move.volume <= 0) continue;
    const history = prior
      .filter((slot) => samePerformedMove(move.performed, slot.performed))
      .sort((a, b) => b.logged_at - a.logged_at);
    const last = history[0] ?? null;
    const bestWeight = history.reduce<number | null>((best, slot) => {
      if (slot.maxWeight == null) return best;
      return best == null ? slot.maxWeight : Math.max(best, slot.maxWeight);
    }, null);
    const bestVolume = history.reduce((best, slot) => Math.max(best, slot.volume), 0);
    const name = move.performed.exercise_name;

    if (move.maxWeight != null && bestWeight != null && move.maxWeight > bestWeight) {
      items.push({
        kind: "weight_pr",
        text: `New PR: ${name} ${formatLb(move.maxWeight)} (prev best ${formatLb(bestWeight)})`,
      });
    } else if (move.maxWeight != null && last?.maxWeight != null && move.maxWeight > last.maxWeight) {
      items.push({
        kind: "weight_up",
        text: `Increased weight: ${name} ${formatLb(move.maxWeight)} (last time ${formatLb(last.maxWeight)})`,
      });
    }

    if (move.volume > 0 && bestVolume > 0 && move.volume > bestVolume) {
      items.push({
        kind: "volume_pr",
        text: `Volume PR: ${name} ${formatLb(move.volume)} (prev best ${formatLb(bestVolume)})`,
      });
    } else if (move.volume > 0 && last && last.volume > 0 && move.volume > last.volume) {
      items.push({
        kind: "volume_up",
        text: `Increased volume: ${name} ${formatLb(move.volume)} (last time ${formatLb(last.volume)})`,
      });
    }
  }

  const currentWorkoutVolume = current.reduce((sum, slot) => sum + slot.volume, 0);
  const previousWorkout = prior
    .filter((slot) => slot.workout_id === workoutId)
    .sort((a, b) => b.logged_at - a.logged_at)[0];
  if (previousWorkout && currentWorkoutVolume > 0) {
    const previousVolume = prior
      .filter((slot) => slot.session_id === previousWorkout.session_id)
      .reduce((sum, slot) => sum + slot.volume, 0);
    if (previousVolume > 0 && currentWorkoutVolume > previousVolume) {
      items.push({
        kind: "workout_volume",
        text: `Workout volume up: ${formatLb(currentWorkoutVolume)} (last time ${formatLb(previousVolume)})`,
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
