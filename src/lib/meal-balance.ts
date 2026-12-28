import type { SuggestMacro } from "@/lib/food-suggestions";

export type MealTotals = {
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  sodium_mg: number;
};

export type MealBalanceNotice = {
  id: string;
  title: string;
  body: string;
  macro?: SuggestMacro;
  actionLabel?: string;
};

export function mealBalanceNotices(totals: MealTotals): MealBalanceNotice[] {
  const calories = Number(totals.calories) || 0;
  if (calories < 150) return [];

  const protein = Number(totals.protein) || 0;
  const carbs = Number(totals.carbs) || 0;
  const fats = Number(totals.fats) || 0;
  const sodium = Number(totals.sodium_mg) || 0;
  const carbShare = (carbs * 4) / calories;
  const fatShare = (fats * 9) / calories;
  const proteinShare = (protein * 4) / calories;
  const notices: MealBalanceNotice[] = [];

  if (carbShare >= 0.7 && protein < 12 && fats < 5) {
    notices.push({
      id: "carb-heavy",
      title: "This meal is mostly carbs",
      body: "A Best Protein or healthy fat can help keep energy steadier.",
      macro: "protein",
      actionLabel: "Balance this meal",
    });
  } else if (fatShare >= 0.55 && protein < 12) {
    notices.push({
      id: "high-fat",
      title: "This meal is high in fat and light on protein",
      body: "A lean Best Protein can help round it out.",
      macro: "protein",
      actionLabel: "See Best options",
    });
  } else if (calories >= 180 && (protein < 15 || proteinShare < 0.15)) {
    notices.push({
      id: "low-protein",
      title: "This meal could use a little more protein",
      body: "Adding a Best Protein source can help you feel satisfied.",
      macro: "protein",
      actionLabel: "See Best options",
    });
  }

  if (sodium > 1000) {
    notices.push({
      id: "sodium",
      title: "This meal is a bit higher in sodium",
      body: "If that was intentional, you can dismiss this note. Water and a lighter next meal can help the day stay balanced.",
    });
  }

  return notices;
}

export function mealBalanceKey(clientId: string, day: string, meal: string) {
  return `apf-meal-balance:${clientId}:${day}:${meal}`;
}
