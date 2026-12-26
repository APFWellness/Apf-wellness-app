"use client";

import { useEffect, useState } from "react";

export type MacroGoalMode = "grams" | "percent";

export type MacroGoalValues = {
  calorie_target: number;
  protein_target: number;
  carb_target: number;
  fat_target: number;
  fiber_target?: number;
};

function round1(value: number) {
  return Math.round(value * 10) / 10;
}

export function gramsFromPercent(percent: number, calories: number, kcalPerGram: number) {
  if (!(calories > 0) || !(kcalPerGram > 0)) return 0;
  return Math.round(((percent / 100) * calories) / kcalPerGram);
}

export function percentFromGrams(grams: number, calories: number, kcalPerGram: number) {
  if (!(calories > 0)) return 0;
  return round1(((grams * kcalPerGram) / calories) * 100);
}

export function macroPercentTotal(values: MacroGoalValues) {
  return round1(
    percentFromGrams(values.protein_target, values.calorie_target, 4) +
      percentFromGrams(values.carb_target, values.calorie_target, 4) +
      percentFromGrams(values.fat_target, values.calorie_target, 9),
  );
}

export function MacroGoalModeToggle({
  mode,
  onChange,
}: {
  mode: MacroGoalMode;
  onChange: (mode: MacroGoalMode) => void;
}) {
  return (
    <div className="flex rounded-full bg-cream p-1" role="group" aria-label="Macro goal units">
      <button className={`tap rounded-full px-3 text-sm font-bold ${mode === "grams" ? "bg-charcoal text-white" : ""}`} type="button" onClick={() => onChange("grams")}>
        Grams
      </button>
      <button className={`tap rounded-full px-3 text-sm font-bold ${mode === "percent" ? "bg-charcoal text-white" : ""}`} type="button" onClick={() => onChange("percent")}>
        %
      </button>
    </div>
  );
}

export function MacroGoalFields({
  mode,
  values,
  onChange,
  labelPrefix = "",
}: {
  mode: MacroGoalMode;
  values: MacroGoalValues;
  onChange: (patch: Partial<MacroGoalValues>) => void;
  labelPrefix?: string;
}) {
  const [percents, setPercents] = useState({
    protein: percentFromGrams(values.protein_target, values.calorie_target, 4),
    carbs: percentFromGrams(values.carb_target, values.calorie_target, 4),
    fat: percentFromGrams(values.fat_target, values.calorie_target, 9),
  });

  useEffect(() => {
    if (mode !== "percent") return;
    setPercents({
      protein: percentFromGrams(values.protein_target, values.calorie_target, 4),
      carbs: percentFromGrams(values.carb_target, values.calorie_target, 4),
      fat: percentFromGrams(values.fat_target, values.calorie_target, 9),
    });
  }, [mode]);

  function setCalories(next: number) {
    if (mode === "percent") {
      onChange({
        calorie_target: next,
        protein_target: gramsFromPercent(percents.protein, next, 4),
        carb_target: gramsFromPercent(percents.carbs, next, 4),
        fat_target: gramsFromPercent(percents.fat, next, 9),
      });
      return;
    }
    onChange({ calorie_target: next });
  }

  function setPercent(key: "protein" | "carbs" | "fat", value: number) {
    const next = { ...percents, [key]: value };
    setPercents(next);
    onChange({
      protein_target: gramsFromPercent(next.protein, values.calorie_target, 4),
      carb_target: gramsFromPercent(next.carbs, values.calorie_target, 4),
      fat_target: gramsFromPercent(next.fat, values.calorie_target, 9),
    });
  }

  const total = mode === "percent" ? round1(percents.protein + percents.carbs + percents.fat) : macroPercentTotal(values);
  const balanced = Math.abs(total - 100) < 0.05;

  return (
    <div className="space-y-2">
      <label className="text-xs font-bold text-muted">
        {labelPrefix}Calories
        <input className="field mt-1" type="number" aria-label={`${labelPrefix}Calories`} value={values.calorie_target} onChange={(e) => setCalories(Number(e.target.value))} />
      </label>
      <div className="grid gap-2 sm:grid-cols-3">
        <MacroField
          label={`${labelPrefix}Protein`}
          mode={mode}
          grams={values.protein_target}
          percent={mode === "percent" ? percents.protein : percentFromGrams(values.protein_target, values.calorie_target, 4)}
          onGrams={(grams) => onChange({ protein_target: grams })}
          onPercent={(percent) => setPercent("protein", percent)}
        />
        <MacroField
          label={`${labelPrefix}Carbs`}
          mode={mode}
          grams={values.carb_target}
          percent={mode === "percent" ? percents.carbs : percentFromGrams(values.carb_target, values.calorie_target, 4)}
          onGrams={(grams) => onChange({ carb_target: grams })}
          onPercent={(percent) => setPercent("carbs", percent)}
        />
        <MacroField
          label={`${labelPrefix}Fat`}
          mode={mode}
          grams={values.fat_target}
          percent={mode === "percent" ? percents.fat : percentFromGrams(values.fat_target, values.calorie_target, 9)}
          onGrams={(grams) => onChange({ fat_target: grams })}
          onPercent={(percent) => setPercent("fat", percent)}
        />
      </div>
      <label className="text-xs font-bold text-muted">
        {labelPrefix}Fiber
        <input className="field mt-1" type="number" aria-label={`${labelPrefix}Fiber`} value={values.fiber_target ?? 25} onChange={(e) => onChange({ fiber_target: Number(e.target.value) })} />
      </label>
      {mode === "percent" && (
        <p className={`text-sm font-bold ${balanced ? "text-[#2f6f4e]" : "text-[#9a5b12]"}`}>
          Total: {total}%{balanced ? "" : " · Balance protein, carbs, and fat to 100% before saving"}
        </p>
      )}
    </div>
  );
}

function MacroField({
  label,
  mode,
  grams,
  percent,
  onGrams,
  onPercent,
}: {
  label: string;
  mode: MacroGoalMode;
  grams: number;
  percent: number;
  onGrams: (grams: number) => void;
  onPercent: (percent: number) => void;
}) {
  return (
    <label className="text-xs font-bold text-muted">
      {label} {mode === "percent" ? "(%)" : "(g)"}
      <input
        className="field mt-1"
        type="number"
        aria-label={`${label} ${mode === "percent" ? "percent" : "grams"}`}
        value={mode === "percent" ? percent : grams}
        onChange={(e) => (mode === "percent" ? onPercent(Number(e.target.value)) : onGrams(Number(e.target.value)))}
      />
      <span className="mt-1 block font-bold text-ink">{mode === "percent" ? `${grams}g` : `${percent}%`}</span>
    </label>
  );
}

export function macroDaysReady(days: MacroGoalValues[], mode: MacroGoalMode) {
  if (mode !== "percent") return true;
  return days.every((day) => Math.abs(macroPercentTotal(day) - 100) < 0.6);
}
