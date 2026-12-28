export const MEALS = ["Meal 1", "Meal 2", "Meal 3", "Meal 4", "Meal 5", "Meal 6"] as const;

export type MealName = (typeof MEALS)[number];

const LEGACY_MEALS: Record<string, MealName> = {
  Breakfast: "Meal 1",
  Lunch: "Meal 2",
  Dinner: "Meal 3",
  Snack: "Meal 4",
  Snacks: "Meal 4",
};

export function normalizeMeal(value: string): MealName | null {
  if ((MEALS as readonly string[]).includes(value)) return value as MealName;
  return LEGACY_MEALS[value] ?? null;
}
