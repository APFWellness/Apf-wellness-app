export type WeightUnit = "lb" | "kg" | "other";

export const KG_TO_LB = 2.2046226218;

export function normalizeLiftWeight(value: unknown): string | null {
  const text = String(value ?? "").trim().replace(/\s+/g, " ");
  if (!text) return null;
  return text.slice(0, 40);
}

export function numericLiftWeight(value: unknown): number | null {
  const text = String(value ?? "").trim();
  if (!/^-?\d+(\.\d+)?$/.test(text)) return null;
  const amount = Number(text);
  return Number.isFinite(amount) ? amount : null;
}

export function isWeightUnit(value: unknown): value is WeightUnit {
  return value === "lb" || value === "kg" || value === "other";
}

export function inferWeightUnit(weight: unknown, unit?: unknown): WeightUnit {
  if (unit === "band") return "other";
  if (isWeightUnit(unit)) return unit;
  const text = normalizeLiftWeight(weight);
  if (!text || numericLiftWeight(text) != null) return "lb";
  return "other";
}

export function weightInPounds(weight: unknown, unit?: unknown): number | null {
  const resolved = inferWeightUnit(weight, unit);
  if (resolved === "other") return null;
  const amount = numericLiftWeight(weight);
  if (amount == null) return null;
  return resolved === "kg" ? amount * KG_TO_LB : amount;
}

export function formatLiftWeight(value: unknown, unit?: unknown): string {
  const text = normalizeLiftWeight(value);
  if (!text) return "—";
  const resolved = inferWeightUnit(text, unit);
  if (resolved === "other") return text;
  const numeric = numericLiftWeight(text);
  if (numeric == null) return text;
  return `${numeric} ${resolved}`;
}

export function formatLoggedSet(reps: unknown, weight: unknown, unit?: unknown): string {
  const repsText = reps == null || String(reps).trim() === "" ? "—" : String(reps).trim();
  return `${repsText} × ${formatLiftWeight(weight, unit)}`;
}

export function formatCardioSet(log: {
  duration_seconds?: unknown;
  speed?: unknown;
  resistance?: unknown;
}): string {
  const seconds = Number(log.duration_seconds);
  const time = Number.isFinite(seconds) && seconds > 0
    ? seconds >= 60
      ? `${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, "0")}`
      : `${Math.round(seconds)} sec`
    : "—";
  const speed = String(log.speed ?? "").trim() || "—";
  const resistance = String(log.resistance ?? "").trim() || "—";
  return `${time} · speed ${speed} · resistance ${resistance}`;
}
