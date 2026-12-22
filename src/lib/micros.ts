export const MICRO_FIELDS = [
  "fiber",
  "sodium_mg",
  "sugar",
  "saturated_fat",
  "cholesterol_mg",
  "potassium_mg",
  "calcium_mg",
  "iron_mg",
  "vitamin_d_mcg",
] as const;

export type MicroField = (typeof MICRO_FIELDS)[number];

export type MicroValues = Record<MicroField, number>;

export function emptyMicros(): MicroValues {
  return {
    fiber: 0,
    sodium_mg: 0,
    sugar: 0,
    saturated_fat: 0,
    cholesterol_mg: 0,
    potassium_mg: 0,
    calcium_mg: 0,
    iron_mg: 0,
    vitamin_d_mcg: 0,
  };
}

export function readMicros(source: Record<string, unknown> | null | undefined): MicroValues {
  const micros = emptyMicros();
  if (!source) return micros;
  for (const field of MICRO_FIELDS) {
    const value = Number(source[field] ?? 0);
    micros[field] = Number.isFinite(value) ? value : 0;
  }
  return micros;
}

export function scaleMicros(source: Record<string, unknown>, multiplier: number, baseServings: number): MicroValues {
  const micros = readMicros(source);
  const factor = baseServings > 0 ? multiplier / baseServings : multiplier;
  for (const field of MICRO_FIELDS) micros[field] = Math.round(micros[field] * factor * 10) / 10;
  return micros;
}
