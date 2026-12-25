import { sql } from "@/lib/db";
import {
  samePerformedMove,
  type LastTime,
  type LastTimeSet,
  type PerformedMove,
} from "@/lib/lift-history";
import { normalizeLiftWeight } from "@/lib/lift-weight";

type HistoryLog = {
  session_id: string;
  workout_id: string;
  workout_exercise_id: string;
  set_number: number;
  weight: number | string | null;
  weight_unit: string | null;
  reps: number | string | null;
  logged_at: string | Date;
  performed_exercise_id: string | null;
  performed_exercise_name: string;
};

function asNumber(value: number | string | null): number | null {
  if (value == null || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function loggedOn(value: string | Date): string {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }
  return String(value ?? "").slice(0, 10);
}

export async function lastTimesForMoves(
  clientId: string,
  sessionId: string,
  workoutId: string,
  moves: PerformedMove[],
): Promise<(LastTime | null)[]> {
  if (!moves.length) return [];
  const rows = await sql<HistoryLog>(
    `select
        sl.session_id,
        s.workout_id,
        sl.workout_exercise_id,
        sl.set_number,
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
       and s.id <> $2
       and s.status = 'completed'
       and sl.completed = true
     order by coalesce(s.completed_at, s.started_at) desc, sl.set_number`,
    [clientId, sessionId],
  );

  type Slot = {
    session_id: string;
    workout_id: string;
    logged_on: string;
    performed: PerformedMove;
    sets: LastTimeSet[];
  };
  const slots = new Map<string, Slot>();
  for (const row of rows) {
    const key = `${row.session_id}:${row.workout_exercise_id}`;
    const existing = slots.get(key);
    const set = {
      set_number: Number(row.set_number),
      weight: normalizeLiftWeight(row.weight),
      weight_unit: row.weight_unit,
      reps: asNumber(row.reps),
    };
    if (existing) {
      existing.sets.push(set);
      continue;
    }
    slots.set(key, {
      session_id: row.session_id,
      workout_id: row.workout_id,
      logged_on: loggedOn(row.logged_at),
      performed: {
        exercise_id: row.performed_exercise_id,
        exercise_name: row.performed_exercise_name,
      },
      sets: [set],
    });
  }

  const ordered = [...slots.values()];
  return moves.map((move) => {
    const matches = ordered.filter((slot) => samePerformedMove(move, slot.performed));
    const preferred = matches.find((slot) => slot.workout_id === workoutId) ?? matches[0] ?? null;
    if (!preferred) return null;
    return {
      session_id: preferred.session_id,
      logged_on: preferred.logged_on,
      workout_id: preferred.workout_id,
      sets: preferred.sets.sort((a, b) => a.set_number - b.set_number),
    };
  });
}
