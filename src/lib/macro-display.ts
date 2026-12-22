export type MacroViewMode = "grams" | "percent";

export const MACRO_VIEW_KEY = "apf-macro-view";

export function readMacroView(): MacroViewMode {
  if (typeof window === "undefined") return "grams";
  return window.localStorage.getItem(MACRO_VIEW_KEY) === "percent" ? "percent" : "grams";
}

export function writeMacroView(mode: MacroViewMode) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(MACRO_VIEW_KEY, mode);
}

export function remainingLabel(logged: number, target: number, unit: string) {
  const delta = target - logged;
  if (Math.abs(delta) < 0.5) return "On target";
  if (delta > 0) return `${Math.round(delta)}${unit} left`;
  return `${Math.round(Math.abs(delta))}${unit} over`;
}

export function percentOfTarget(logged: number, target: number) {
  if (!(target > 0)) return 0;
  return Math.round((logged / target) * 100);
}

export function macroCalorieSplit(protein: number, carbs: number, fats: number) {
  const proteinKcal = Math.max(0, protein) * 4;
  const carbKcal = Math.max(0, carbs) * 4;
  const fatKcal = Math.max(0, fats) * 9;
  const total = proteinKcal + carbKcal + fatKcal;
  if (total <= 0) return { protein: 0, carbs: 0, fats: 0 };
  return {
    protein: Math.round((proteinKcal / total) * 100),
    carbs: Math.round((carbKcal / total) * 100),
    fats: Math.round((fatKcal / total) * 100),
  };
}
