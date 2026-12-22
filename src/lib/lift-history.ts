export type LastTimeSet = {
  set_number: number;
  weight: number | null;
  reps: number | null;
};

export type LastTime = {
  session_id: string;
  logged_on: string;
  workout_id: string;
  sets: LastTimeSet[];
};

export type PerformedMove = {
  exercise_id: string | null;
  exercise_name: string;
};

export function samePerformedMove(left: PerformedMove, right: PerformedMove): boolean {
  if (left.exercise_id && right.exercise_id) return left.exercise_id === right.exercise_id;
  return left.exercise_name.trim().toLowerCase() === right.exercise_name.trim().toLowerCase();
}

export function formatLastTimeDate(value: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}T12:00:00Z`));
}

export function formatLastSet(set: LastTimeSet): string {
  const weight = set.weight == null ? "—" : String(set.weight);
  const reps = set.reps == null ? "—" : String(set.reps);
  return `${weight} × ${reps}`;
}

export function formatLastTimeSummary(last: LastTime): string {
  const bits = last.sets.map((set) => {
    const weight = set.weight == null ? "—" : `${set.weight} lb`;
    const reps = set.reps == null ? "—" : String(set.reps);
    return `${weight} × ${reps}`;
  });
  return `Last time (${formatLastTimeDate(last.logged_on)}): ${bits.join(", ")}`;
}
