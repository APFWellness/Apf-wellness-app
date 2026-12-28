export type SetPlanItem = {
  reps: string;
  rest_seconds: number;
};

export type SetPlanMove = {
  sets: number;
  reps: string;
  rest_seconds: number;
  set_plan?: unknown;
};

export function parseSetPlan(value: unknown): SetPlanItem[] {
  let raw = value;
  if (typeof raw === "string") {
    try {
      raw = JSON.parse(raw);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const row = item as { reps?: unknown; rest_seconds?: unknown };
    const reps = String(row.reps ?? "").trim();
    const rest = Number(row.rest_seconds);
    if (!reps || !Number.isFinite(rest)) return [];
    return [{ reps, rest_seconds: Math.max(0, Math.round(rest)) }];
  });
}

export function prescribedSet(move: SetPlanMove, setNumber: number): SetPlanItem {
  const plan = parseSetPlan(move.set_plan);
  const item = plan[setNumber - 1] ?? plan[plan.length - 1];
  if (item) return item;
  return { reps: move.reps, rest_seconds: move.rest_seconds };
}

export function resizeSetPlan(plan: SetPlanItem[], sets: number, reps: string, restSeconds: number): SetPlanItem[] {
  const count = Math.max(1, Math.round(sets) || 1);
  const next = plan.slice(0, count);
  while (next.length < count) {
    const previous = next[next.length - 1];
    next.push(previous ? { ...previous } : { reps, rest_seconds: restSeconds });
  }
  return next;
}

export function setPlanIsVaried(move: SetPlanMove): boolean {
  const plan = parseSetPlan(move.set_plan);
  if (plan.length < 2) return false;
  return plan.some((item) => item.reps !== plan[0].reps || item.rest_seconds !== plan[0].rest_seconds);
}

export function repsSummary(move: SetPlanMove): string {
  if (!setPlanIsVaried(move)) return prescribedSet(move, 1).reps;
  return Array.from({ length: Math.max(1, move.sets) }, (_, index) => prescribedSet(move, index + 1).reps).join(" / ");
}
