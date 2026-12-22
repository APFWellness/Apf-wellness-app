"use client";

import { useEffect, useState } from "react";
import {
  macroCalorieSplit,
  percentOfTarget,
  readMacroView,
  remainingLabel,
  writeMacroView,
  type MacroViewMode,
} from "@/lib/macro-display";

export type MacroSummaryValues = {
  protein: number;
  proteinGoal: number;
  carbs: number;
  carbGoal: number;
  fats: number;
  fatGoal: number;
  fiber: number;
  fiberGoal: number;
  sodium: number;
  sodiumLimit: number;
};

export function MacroViewToggle({
  mode,
  onChange,
}: {
  mode: MacroViewMode;
  onChange: (mode: MacroViewMode) => void;
}) {
  return (
    <div className="flex rounded-full bg-cream p-1" role="group" aria-label="Macro display">
      <button
        className={`tap rounded-full px-3 text-sm font-bold ${mode === "grams" ? "bg-charcoal text-white" : "text-ink"}`}
        type="button"
        onClick={() => onChange("grams")}
      >
        Grams left
      </button>
      <button
        className={`tap rounded-full px-3 text-sm font-bold ${mode === "percent" ? "bg-charcoal text-white" : "text-ink"}`}
        type="button"
        onClick={() => onChange("percent")}
      >
        % of macros
      </button>
    </div>
  );
}

export function useMacroView() {
  const [mode, setMode] = useState<MacroViewMode>("grams");
  useEffect(() => {
    setMode(readMacroView());
  }, []);
  function update(next: MacroViewMode) {
    setMode(next);
    writeMacroView(next);
  }
  return [mode, update] as const;
}

export function MacroSummaryRows({
  mode,
  values,
  onSelectMacro,
}: {
  mode: MacroViewMode;
  values: MacroSummaryValues;
  onSelectMacro?: (macro: "protein" | "carbs" | "fats" | "fiber") => void;
}) {
  const split = macroCalorieSplit(values.protein, values.carbs, values.fats);
  const rows = [
    { key: "protein", label: "Protein", logged: values.protein, target: values.proteinGoal, unit: "g", split: split.protein },
    { key: "carbs", label: "Carbs", logged: values.carbs, target: values.carbGoal, unit: "g", split: split.carbs },
    { key: "fats", label: "Fat", logged: values.fats, target: values.fatGoal, unit: "g", split: split.fats },
    { key: "fiber", label: "Fiber", logged: values.fiber, target: values.fiberGoal, unit: "g", split: null },
    { key: "sodium", label: "Sodium", logged: values.sodium, target: values.sodiumLimit, unit: "mg", split: null },
  ] as const;

  return (
    <div className="space-y-3">
      {mode === "percent" && (
        <p className="text-center text-sm font-bold">
          Protein {split.protein}% · Carbs {split.carbs}% · Fat {split.fats}%
        </p>
      )}
      {rows.map((row) => {
        const pct = Math.min(100, percentOfTarget(row.logged, row.target));
        const ofTarget = percentOfTarget(row.logged, row.target);
        const detail =
          mode === "grams"
            ? remainingLabel(row.logged, row.target, row.unit)
            : row.split == null
              ? `${ofTarget}% of target`
              : `${ofTarget}% of target · ${row.split}% of calories`;
        const selectable = onSelectMacro && row.key !== "sodium";
        const content = (
          <>
            <div className="flex justify-between gap-2 text-sm font-bold">
              <span>{row.label}</span>
              <span>
                {mode === "grams"
                  ? `${Math.round(row.logged)}${row.unit} / ${row.target}${row.unit}`
                  : `${ofTarget}%`}
              </span>
            </div>
            <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-cream">
              <div className="h-full rounded-full bg-blush" style={{ width: `${pct}%` }} />
            </div>
            <p className="mt-1 text-xs text-muted">{detail}</p>
          </>
        );
        if (!selectable) return <div key={row.key}>{content}</div>;
        return (
          <button
            key={row.key}
            className="block w-full text-left"
            type="button"
            onClick={() => onSelectMacro(row.key as "protein" | "carbs" | "fats" | "fiber")}
          >
            {content}
          </button>
        );
      })}
    </div>
  );
}
