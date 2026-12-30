export const AMOUNT_UNITS = ["serving", "g", "oz", "ml", "fl oz", "cup", "tbsp", "tsp", "lb"] as const;

export type AmountUnit = (typeof AMOUNT_UNITS)[number];

const GRAMS: Record<string, number> = {
  g: 1,
  oz: 28.3495,
  lb: 453.592,
};

const ML: Record<string, number> = {
  ml: 1,
  "fl oz": 29.5735,
  cup: 240,
  tbsp: 15,
  tsp: 5,
};

export type ServingBasis = {
  serving_qty?: number;
  serving_unit?: string;
  serving_grams?: number | null;
  serving_ml?: number | null;
};

export function servingBasis(food: ServingBasis) {
  const qty = Number(food.serving_qty) || 1;
  const unit = (food.serving_unit || "serving").toLowerCase();
  const grams = positive(food.serving_grams) ?? gramsFrom(qty, unit);
  const ml = positive(food.serving_ml) ?? mlFrom(qty, unit);
  return { grams, ml };
}

export function unitConvertible(unit: string, food: ServingBasis) {
  if (!unit || unit === "serving") return true;
  const basis = servingBasis(food);
  if (GRAMS[unit]) return basis.grams != null;
  if (ML[unit]) return basis.ml != null;
  return false;
}

export function availableUnits(food: ServingBasis): AmountUnit[] {
  return AMOUNT_UNITS.filter((unit) => unitConvertible(unit, food));
}

export function servingMultiplier(amount: number, unit: string, food: ServingBasis) {
  const safeAmount = Number.isFinite(amount) && amount > 0 ? amount : 0;
  if (unit === "serving" || !unit) return safeAmount;
  const basis = servingBasis(food);
  if (GRAMS[unit] && basis.grams) return (safeAmount * GRAMS[unit]) / basis.grams;
  if (ML[unit] && basis.ml) return (safeAmount * ML[unit]) / basis.ml;
  return 0;
}

export function unitLabel(unit: string, food: ServingBasis) {
  if (unit !== "serving") return unit;
  const qty = Number(food.serving_qty) || 1;
  const foodUnit = food.serving_unit || "serving";
  if (foodUnit === "serving" && qty === 1) return "serving";
  return `serving (${qty} ${foodUnit})`;
}

export function formatLoggedAmount(amount: number, unit: string) {
  const safe = Number.isFinite(amount) ? amount : 1;
  const text = Number.isInteger(safe) ? String(safe) : String(Math.round(safe * 100) / 100);
  if (!unit || unit === "serving") return `${text} serving${safe === 1 ? "" : "s"}`;
  return `${text} ${unit}`;
}

function gramsFrom(qty: number, unit: string) {
  if (GRAMS[unit]) return qty * GRAMS[unit];
  return null;
}

function mlFrom(qty: number, unit: string) {
  if (ML[unit]) return qty * ML[unit];
  return null;
}

function positive(value: number | null | undefined) {
  const next = Number(value);
  return Number.isFinite(next) && next > 0 ? next : null;
}
