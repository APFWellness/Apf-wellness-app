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

export function formatLiftWeight(value: unknown): string {
  const text = normalizeLiftWeight(value);
  if (!text) return "—";
  const numeric = numericLiftWeight(text);
  if (numeric == null) return text;
  return `${numeric} lb`;
}

export function formatLoggedSet(reps: unknown, weight: unknown): string {
  const repsText = reps == null || String(reps).trim() === "" ? "—" : String(reps).trim();
  return `${repsText} × ${formatLiftWeight(weight)}`;
}
