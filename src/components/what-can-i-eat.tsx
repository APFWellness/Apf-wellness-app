"use client";

import { useMemo, useState } from "react";
import { api } from "@/lib/api";
import { MEALS } from "@/lib/meals";
import { scaleSuggestion, type SuggestMacro, type SuggestTier } from "@/lib/food-suggestions";
import { budgetEmptyMessage, fittingSuggestions, type MacroBudget } from "@/lib/food-budget";
import { studioToday } from "@/lib/dates";

const MACROS: { key: SuggestMacro; label: string }[] = [
  { key: "protein", label: "Protein" },
  { key: "carbs", label: "Carbs" },
  { key: "fats", label: "Fat" },
  { key: "fiber", label: "Fiber" },
];

export type RemainingMacros = {
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  fiber: number;
};

export function WhatCanIEatButton({
  clientId,
  remaining,
  budget,
  initialMacro = "protein",
  onLogged,
}: {
  clientId: string;
  remaining: RemainingMacros;
  budget: MacroBudget;
  initialMacro?: SuggestMacro;
  onLogged?: (meal: (typeof MEALS)[number]) => void;
}) {
  const [open, setOpen] = useState(false);
  const [macro, setMacro] = useState<SuggestMacro>(initialMacro);

  return (
    <>
      <button
        className="btn btn-primary w-full"
        type="button"
        onClick={() => {
          setMacro(initialMacro);
          setOpen(true);
        }}
      >
        What can I eat?
      </button>
      {open && (
        <WhatCanIEatDialog
          clientId={clientId}
          remaining={remaining}
          budget={budget}
          macro={macro}
          onMacro={setMacro}
          onClose={() => setOpen(false)}
          onLogged={onLogged}
        />
      )}
    </>
  );
}

export function WhatCanIEatDialog({
  clientId,
  remaining,
  budget,
  macro,
  onMacro,
  onClose,
  onLogged,
  initialMeal = "Meal 1",
}: {
  clientId: string;
  remaining: RemainingMacros;
  budget: MacroBudget;
  macro: SuggestMacro;
  onMacro: (macro: SuggestMacro) => void;
  onClose: () => void;
  onLogged?: (meal: (typeof MEALS)[number]) => void;
  initialMeal?: (typeof MEALS)[number];
}) {
  const defaultTarget = Math.max(0, Math.round(remaining[macro]));
  const [target, setTarget] = useState(String(defaultTarget || 10));
  const [meal, setMeal] = useState<(typeof MEALS)[number]>(initialMeal);
  const [tier, setTier] = useState<SuggestTier>("best");
  const [message, setMessage] = useState("");
  const targetGrams = Number(target) || 0;

  const suggestions = useMemo(
    () => fittingSuggestions(macro, tier, targetGrams, budget),
    [macro, tier, targetGrams, budget],
  );
  const emptyMessage = suggestions.length === 0 ? budgetEmptyMessage(macro, tier, budget) : "";

  async function add(foodName: string, scaled: ReturnType<typeof scaleSuggestion>) {
    setMessage("");
    try {
      await api("/api/nutrition", {
        method: "POST",
        body: JSON.stringify({
          client_id: clientId,
          logged_on: studioToday(),
          meal_type: meal,
          food_name: foodName,
          calories: scaled.calories,
          protein: scaled.protein,
          carbs: scaled.carbs,
          fats: scaled.fats,
          fiber: scaled.fiber,
          serving_qty: scaled.grams,
          serving_unit: "g",
          servings: 1,
          logged_amount: scaled.grams,
          logged_unit: "g",
          serving_grams: scaled.grams,
        }),
      });
      setMessage(`${foodName} added to ${meal}.`);
      onLogged?.(meal);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Could not add that food");
    }
  }

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/40 p-4 sm:items-center">
      <div className="card max-h-[90dvh] w-full max-w-lg space-y-3 overflow-y-auto p-4">
        <h2 className="display text-2xl">What can I eat?</h2>
        <p className="text-sm text-muted">Suggestions start with APF Best foods. Switch to Good if you want those options too.</p>
        <div className="flex flex-wrap gap-2">
          <button className={`btn ${tier === "best" ? "btn-primary" : "btn-ghost"}`} type="button" onClick={() => setTier("best")}>
            APF Best
          </button>
          <button className={`btn ${tier === "good" ? "btn-primary" : "btn-ghost"}`} type="button" onClick={() => setTier("good")}>
            APF Good
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          {MACROS.map((item) => (
            <button
              key={item.key}
              className={`btn ${macro === item.key ? "btn-primary" : "btn-ghost"}`}
              type="button"
              onClick={() => {
                onMacro(item.key);
                setTarget(String(Math.max(0, Math.round(remaining[item.key])) || 10));
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
        <label className="grid gap-1 text-sm font-bold">
          Target grams
          <input className="field" inputMode="decimal" value={target} onChange={(e) => setTarget(e.target.value)} />
        </label>
        <p className="text-sm text-muted">
          Portions are scaled to {targetGrams || 0}g {MACROS.find((item) => item.key === macro)?.label.toLowerCase()}.
        </p>
        <label className="grid gap-1 text-sm font-bold">
          Add to
          <select className="field" value={meal} onChange={(e) => setMeal(e.target.value as (typeof MEALS)[number])}>
            {MEALS.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
        <div className="space-y-2">
          {emptyMessage && <p className="rounded-2xl bg-cream p-3 text-sm">{emptyMessage}</p>}
          {suggestions.map(({ food, scaled }) => (
            <article key={food.name} className="rounded-2xl bg-[#e5f3ea] p-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-bold">{food.name}</p>
                  <p className="text-sm text-muted">
                    {scaled.household} · {scaled.grams}g / {scaled.ounces} oz
                  </p>
                  <p className="text-sm">
                    {scaled.calories} kcal · {scaled.protein}p · {scaled.carbs}c · {scaled.fats}f · {scaled.fiber}g fiber
                  </p>
                  <p className="text-xs font-bold">Fits today’s macros, including your allotted variance</p>
                </div>
              </div>
              <button className="btn btn-primary mt-2 w-full" type="button" onClick={() => void add(food.name, scaled)}>
                Add to {meal}
              </button>
            </article>
          ))}
        </div>
        {message && <p className="text-sm text-muted">{message}</p>}
        <button className="btn btn-ghost w-full" type="button" onClick={onClose}>Close</button>
      </div>
    </div>
  );
}
