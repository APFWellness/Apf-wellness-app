import { SUGGEST_FOODS, scaleSuggestion, type SuggestFood, type SuggestMacro, type SuggestTier } from "@/lib/food-suggestions";
import { normalizeVariance, varianceWindow, type MacroVariance } from "@/lib/macro-variance";

export type MacroBudget = {
  goals: { calories: number; protein: number; carbs: number; fats: number };
  consumed: { calories: number; protein: number; carbs: number; fats: number };
  varianceMode?: string;
  varianceValue?: number;
};

const MACRO_LABEL: Record<"protein" | "carbs" | "fats", string> = {
  protein: "Protein",
  carbs: "Carbs",
  fats: "Fat",
};

export function macroHeadroom(budget: MacroBudget) {
  const variance = normalizeVariance(budget.varianceMode, budget.varianceValue);
  const headroom = {
    protein: 0,
    carbs: 0,
    fats: 0,
    calories: Math.max(0, budget.goals.calories - budget.consumed.calories),
  };
  for (const macro of ["protein", "carbs", "fats"] as const) {
    const maxAllowed = budget.goals[macro] + varianceWindow(budget.goals[macro], variance);
    headroom[macro] = Math.max(0, maxAllowed - budget.consumed[macro]);
  }
  return { headroom, variance };
}

export function portionFitsBudget(
  portion: { calories: number; protein: number; carbs: number; fats: number },
  budget: MacroBudget,
) {
  const { headroom } = macroHeadroom(budget);
  return (
    portion.protein <= headroom.protein + 1e-6 &&
    portion.carbs <= headroom.carbs + 1e-6 &&
    portion.fats <= headroom.fats + 1e-6 &&
    portion.calories <= headroom.calories + 1e-6
  );
}

export function fittingSuggestions(macro: SuggestMacro, tier: SuggestTier, targetGrams: number, budget: MacroBudget) {
  const { headroom } = macroHeadroom(budget);
  return SUGGEST_FOODS.filter((food) => food.macro === macro && food.tier === tier)
    .map((food) => ({ food, scaled: scaleSuggestion(food, targetGrams) }))
    .filter(({ scaled }) => portionFitsBudget(scaled, budget))
    .sort((a, b) => sideLoad(a.scaled, headroom) - sideLoad(b.scaled, headroom));
}

function sideLoad(
  portion: { protein: number; carbs: number; fats: number },
  headroom: { protein: number; carbs: number; fats: number },
) {
  return (
    portion.protein / Math.max(headroom.protein, 0.1) +
    portion.carbs / Math.max(headroom.carbs, 0.1) +
    portion.fats / Math.max(headroom.fats, 0.1)
  );
}

export function budgetEmptyMessage(macro: SuggestMacro, tier: SuggestTier, budget: MacroBudget) {
  const { headroom, variance } = macroHeadroom(budget);
  const windowLabel = variance.mode === "percent" ? `±${variance.value}%` : `±${variance.value}g`;
  const limited = (["protein", "carbs", "fats"] as const).filter((key) => headroom[key] <= 0.05);
  const listName = tier === "best" ? "Best" : "Good";
  if (limited.length) {
    const names = limited.map((key) => MACRO_LABEL[key]).join(" and ");
    return `${names} ${limited.length > 1 ? "are" : "is"} at the limit, including your ${windowLabel} variance. No ${listName} ${macro === "fats" ? "fat" : macro} option fits without going over.`;
  }
  if (headroom.calories <= 0) {
    return `Calories are at today’s limit. No ${listName} option fits without going over.`;
  }
  return `No ${listName} option can hit that amount without going over another macro’s goal plus your ${windowLabel} variance.`;
}

export function budgetFromDiary(input: {
  calorieGoal: number;
  proteinGoal: number;
  carbGoal: number;
  fatGoal: number;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  varianceMode?: string;
  varianceValue?: number;
}): MacroBudget {
  return {
    goals: {
      calories: input.calorieGoal,
      protein: input.proteinGoal,
      carbs: input.carbGoal,
      fats: input.fatGoal,
    },
    consumed: {
      calories: input.calories,
      protein: input.protein,
      carbs: input.carbs,
      fats: input.fats,
    },
    varianceMode: input.varianceMode,
    varianceValue: input.varianceValue,
  };
}

export type { SuggestFood, MacroVariance };
