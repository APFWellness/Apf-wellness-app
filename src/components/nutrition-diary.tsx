"use client";

import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { ClientMacroPanel, CoachMacroControls } from "@/components/macro-controls";
import { MacroSummaryRows, MacroViewToggle, useMacroView } from "@/components/macro-summary";
import { MacroWeekEditor } from "@/components/macro-week-editor";
import { WhatCanIEatButton, WhatCanIEatDialog } from "@/components/what-can-i-eat";
import { ApfFoodListButton } from "@/components/apf-food-list";
import { APF_FOOD_SECTIONS } from "@/lib/apf-food-list";
import { VoiceFoodLogButton } from "@/components/voice-food-log";
import { mealBalanceKey, mealBalanceNotices } from "@/lib/meal-balance";
import { budgetFromDiary } from "@/lib/food-budget";
import type { SuggestMacro } from "@/lib/food-suggestions";
import { MICRO_FIELDS, readMicros, scaleMicros, type MicroField } from "@/lib/micros";

import { MEALS, normalizeMeal } from "@/lib/meals";
import { AMOUNT_UNITS, availableUnits, formatLoggedAmount, servingBasis, servingMultiplier, unitLabel } from "@/lib/servings";
import { studioToday } from "@/lib/dates";
const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

type DayTarget = {
  weekday: number;
  day_type: string;
  calorie_target: number;
  protein_target: number;
  carb_target: number;
  fat_target: number;
  fiber_target?: number;
};

type Log = {
  id: string;
  meal_type: string;
  food_name: string;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  serving_qty: number;
  serving_unit: string;
  servings: number;
  logged_amount?: number | null;
  logged_unit?: string | null;
  serving_grams?: number | null;
  serving_ml?: number | null;
  fiber?: number;
  sodium_mg?: number;
  sugar?: number;
  saturated_fat?: number;
  cholesterol_mg?: number;
  potassium_mg?: number;
  calcium_mg?: number;
  iron_mg?: number;
  vitamin_d_mcg?: number;
};

type FoodHit = {
  id?: string;
  food_name?: string;
  name?: string;
  category?: string;
  serving_qty?: number;
  serving_unit?: string;
  servings?: number;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  fiber?: number;
  sodium_mg?: number;
  sugar?: number;
  saturated_fat?: number;
  cholesterol_mg?: number;
  potassium_mg?: number;
  calcium_mg?: number;
  iron_mg?: number;
  vitamin_d_mcg?: number;
  source?: string;
};

type DiaryPayload = {
  client: {
    id: string;
    name: string;
    water_target_oz: number;
    nutrition_notes: string;
    can_edit_own_macros?: boolean;
    assigned_trainer_id?: string | null;
    macro_variance_mode?: string;
    macro_variance_value?: number;
    sodium_limit_mg?: number;
    sugar_limit_g?: number | null;
    saturated_fat_limit_g?: number | null;
    cholesterol_limit_mg?: number | null;
    potassium_goal_mg?: number | null;
    calcium_goal_mg?: number | null;
    iron_goal_mg?: number | null;
    vitamin_d_goal_mcg?: number | null;
  };
  pending_macro_request?: {
    id: string;
    request_type: "permission" | "targets";
    requested_note: string;
    requested_targets_json: { days?: DayTarget[] } | null;
    status: string;
  } | null;
  day: string;
  weekday: number;
  day_target: DayTarget;
  training_weekdays: number[];
  logs: Log[];
  recent: FoodHit[];
  frequent: FoodHit[];
  water_oz: number;
  day_note: string;
};

export function NutritionDiary({
  clientId,
  mode,
  initialDay,
  showCoachTools = true,
  onDayChange,
}: {
  clientId: string;
  mode: "client" | "coach";
  initialDay?: string;
  showCoachTools?: boolean;
  onDayChange?: (day: string) => void;
}) {
  const [day, setDay] = useState(initialDay ?? "");
  const [data, setData] = useState<DiaryPayload | null>(null);
  const [meal, setMeal] = useState<(typeof MEALS)[number] | null>(null);
  const [copy, setCopy] = useState<{ kind: "day" } | { kind: "meal"; meal: (typeof MEALS)[number] } | null>(null);
  const [editing, setEditing] = useState<Log | null>(null);
  const [error, setError] = useState("");
  const [macroView, setMacroView] = useMacroView();
  const [suggestMacro, setSuggestMacro] = useState<SuggestMacro | null>(null);
  const [suggestMeal, setSuggestMeal] = useState<(typeof MEALS)[number]>("Meal 1");
  const [dismissedMeals, setDismissedMeals] = useState<Record<string, boolean>>({});
  const [balanceBanner, setBalanceBanner] = useState<{ meal: (typeof MEALS)[number]; title: string; body: string; macro?: SuggestMacro } | null>(null);

  async function load(nextDay = day) {
    const query = new URLSearchParams({ clientId });
    if (nextDay) query.set("date", nextDay);
    const payload = await api<DiaryPayload>(`/api/nutrition?${query.toString()}`);
    setData(payload);
    setDay(payload.day);
    onDayChange?.(payload.day);
  }

  useEffect(() => {
    void load(initialDay || "").catch((err: Error) => setError(err.message));
  }, [clientId, initialDay]);

  useEffect(() => {
    if (!data) return;
    const next: Record<string, boolean> = {};
    for (const mealName of MEALS) {
      next[mealName] = window.localStorage.getItem(mealBalanceKey(clientId, data.day, mealName)) === "1";
    }
    setDismissedMeals(next);
  }, [clientId, data?.day]);

  const totals = useMemo(() => sumLogs(data?.logs ?? []), [data]);

  function dismissMealNotice(mealName: string) {
    if (!data) return;
    window.localStorage.setItem(mealBalanceKey(clientId, data.day, mealName), "1");
    setDismissedMeals((current) => ({ ...current, [mealName]: true }));
    setBalanceBanner((current) => (current?.meal === mealName ? null : current));
  }

  function openBalance(mealName: (typeof MEALS)[number], macro: SuggestMacro = "protein") {
    setSuggestMeal(mealName);
    setSuggestMacro(macro);
  }

  async function refreshAfterLog(mealName?: (typeof MEALS)[number]) {
    const query = new URLSearchParams({ clientId });
    if (day) query.set("date", day);
    const payload = await api<DiaryPayload>(`/api/nutrition?${query.toString()}`);
    setData(payload);
    setDay(payload.day);
    onDayChange?.(payload.day);
    if (mode !== "client" || !mealName) return;
    const rows = payload.logs.filter((log) => normalizeMeal(log.meal_type) === mealName);
    const notice = mealBalanceNotices(sumLogs(rows))[0];
    const dismissed = window.localStorage.getItem(mealBalanceKey(clientId, payload.day, mealName)) === "1";
    setBalanceBanner(notice && !dismissed ? { meal: mealName, title: notice.title, body: notice.body, macro: notice.macro } : null);
  }

  if (!data) return <p>{error || "Loading diary…"}</p>;

  const diary = data;
  const target = diary.day_target;
  const remaining = Math.round(target.calorie_target - totals.calories);
  const macroBudget = budgetFromDiary({
    calorieGoal: target.calorie_target,
    proteinGoal: target.protein_target,
    carbGoal: target.carb_target,
    fatGoal: target.fat_target,
    calories: totals.calories,
    protein: totals.protein,
    carbs: totals.carbs,
    fats: totals.fats,
    varianceMode: diary.client.macro_variance_mode,
    varianceValue: diary.client.macro_variance_value,
  });
  const weekdayLabel = WEEKDAYS[(diary.weekday || 1) - 1];

  async function shift(days: number) {
    const next = shiftDate(diary.day, days);
    await load(next);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <button className="btn btn-ghost" onClick={() => void shift(-1)}>Prev</button>
        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">{weekdayLabel}</p>
          <h1 className="display text-3xl">{mode === "coach" ? data.client.name : "Diary"}</h1>
          <p className="text-sm font-bold text-[#9a5b12]">{target.day_type} Target</p>
          <input
            className="field mt-2"
            type="date"
            value={data.day}
            aria-label="Diary date"
            onChange={(event) => void load(event.target.value)}
          />
        </div>
        <button className="btn btn-ghost" onClick={() => void shift(1)}>Next</button>
      </div>
      <button className="btn btn-ghost w-full" type="button" onClick={() => setCopy({ kind: "day" })}>
        Copy Day
      </button>
      <ApfFoodListButton />
      {mode === "client" && (
        <VoiceFoodLogButton
          clientId={clientId}
          day={data.day}
          onLogged={(loggedDay) => {
            void load(loggedDay);
          }}
        />
      )}

      <section className="card p-4">
        <p className="text-center text-xs font-bold uppercase tracking-[0.16em] text-muted">Calories remaining</p>
        <div className="mt-3 grid grid-cols-3 items-end text-center">
          <Eq label="Goal" value={target.calorie_target} />
          <Eq label="Food" value={Math.round(totals.calories)} />
          <Eq label="Remaining" value={remaining} emphasize />
        </div>
        <p className="mt-2 text-center text-sm text-muted">
          {target.calorie_target} − {Math.round(totals.calories)} = {remaining}
        </p>
        <div className="mt-4 flex justify-center">
          <MacroViewToggle mode={macroView} onChange={setMacroView} />
        </div>
        <div className="mt-4">
          <MacroSummaryRows
            mode={macroView}
            onSelectMacro={mode === "client" ? (macro) => setSuggestMacro(macro) : undefined}
            values={{
              protein: totals.protein,
              proteinGoal: target.protein_target,
              carbs: totals.carbs,
              carbGoal: target.carb_target,
              fats: totals.fats,
              fatGoal: target.fat_target,
              fiber: totals.fiber,
              fiberGoal: target.fiber_target ?? 25,
              sodium: totals.sodium_mg,
              sodiumLimit: Number(diary.client.sodium_limit_mg ?? 2300),
            }}
          />
        </div>
        {mode === "client" && (
          <div className="mt-4">
            <WhatCanIEatButton
              clientId={clientId}
              remaining={{
                calories: remaining,
                protein: target.protein_target - totals.protein,
                carbs: target.carb_target - totals.carbs,
                fats: target.fat_target - totals.fats,
                fiber: (target.fiber_target ?? 25) - totals.fiber,
              }}
              budget={macroBudget}
              onLogged={(loggedMeal) => void refreshAfterLog(loggedMeal)}
            />
          </div>
        )}
      </section>
      {suggestMacro && (
        <WhatCanIEatDialog
          clientId={clientId}
          remaining={{
            calories: remaining,
            protein: target.protein_target - totals.protein,
            carbs: target.carb_target - totals.carbs,
            fats: target.fat_target - totals.fats,
            fiber: (target.fiber_target ?? 25) - totals.fiber,
          }}
          budget={macroBudget}
          macro={suggestMacro}
          initialMeal={suggestMeal}
          onMacro={setSuggestMacro}
          onClose={() => setSuggestMacro(null)}
          onLogged={(loggedMeal) => void refreshAfterLog(loggedMeal)}
        />
      )}

      <MicrosSection client={diary.client} totals={totals} mode={mode} clientId={clientId} onSaved={() => void load(diary.day)} />

      {balanceBanner && mode === "client" && (
        <section className="card space-y-2 border-[#e8d7b8] bg-[#fbf6ee] p-4">
          <p className="font-bold">{balanceBanner.meal}: {balanceBanner.title}</p>
          <p className="text-sm text-muted">{balanceBanner.body}</p>
          <div className="flex flex-wrap gap-2">
            {balanceBanner.macro && (
              <button className="btn btn-blush" type="button" onClick={() => openBalance(balanceBanner.meal, balanceBanner.macro)}>
                Balance this meal
              </button>
            )}
            <button className="btn btn-ghost" type="button" onClick={() => setBalanceBanner(null)}>
              Dismiss
            </button>
          </div>
        </section>
      )}

      {MEALS.map((mealName) => {
        const rows = data.logs.filter((log) => normalizeMeal(log.meal_type) === mealName);
        const mealTotals = sumLogs(rows);
        const notices = dismissedMeals[mealName] ? [] : mealBalanceNotices(mealTotals);
        return (
          <section key={mealName} className="card overflow-hidden">
            <div className="flex items-center justify-between bg-cream px-4 py-3">
              <h2 className="display text-2xl">{mealName}</h2>
              <p className="text-sm font-bold">{Math.round(mealTotals.calories)} kcal</p>
            </div>
            <p className="px-4 pt-2 text-xs text-muted">
              {Math.round(mealTotals.protein)}p · {Math.round(mealTotals.carbs)}c · {Math.round(mealTotals.fats)}f
            </p>
            {notices.length > 0 && (
              <div className="mx-4 mt-3 space-y-2 rounded-2xl bg-[#fbf6ee] p-3">
                {notices.map((notice) => (
                  <div key={notice.id}>
                    <p className="text-sm font-bold">{notice.title}</p>
                    <p className="text-sm text-muted">{notice.body}</p>
                  </div>
                ))}
                <div className="flex flex-wrap gap-2 pt-1">
                  {mode === "client" && notices.some((notice) => notice.macro) && (
                    <button
                      className="btn btn-blush"
                      type="button"
                      onClick={() => openBalance(mealName, notices.find((notice) => notice.macro)?.macro ?? "protein")}
                    >
                      {notices.find((notice) => notice.actionLabel)?.actionLabel ?? "Balance this meal"}
                    </button>
                  )}
                  <button className="btn btn-ghost" type="button" onClick={() => dismissMealNotice(mealName)}>
                    Dismiss
                  </button>
                </div>
              </div>
            )}
            <div className="divide-y divide-line">
              {rows.map((log) => (
                <div key={log.id} className="flex items-start justify-between gap-3 px-4 py-3">
                  <div>
                    <p className="font-bold">{log.food_name}</p>
                    <p className="text-sm text-muted">
                      {log.logged_amount ? formatLoggedAmount(Number(log.logged_amount), log.logged_unit || "serving") : servingLabel(log.servings, log.serving_qty, log.serving_unit)} · {Math.round(log.calories)} kcal · {Math.round(log.protein)}p · {Math.round(log.carbs)}c · {Math.round(log.fats)}f
                    </p>
                  </div>
                  {mode === "client" && (
                    <div className="flex gap-2">
                      <button className="tap px-2 text-sm font-bold" type="button" onClick={() => setEditing(log)}>Edit</button>
                      <button className="tap px-2 text-sm font-bold" onClick={() => void api(`/api/nutrition/${log.id}`, { method: "DELETE" }).then(() => load(data.day))}>
                        Remove
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
            <div className="flex gap-2 p-3">
              {mode === "client" && (
                <button className="btn btn-primary flex-1" onClick={() => setMeal(mealName)}>+ Add Food</button>
              )}
              {rows.length > 0 && (
                <button className="btn btn-ghost" type="button" onClick={() => setCopy({ kind: "meal", meal: mealName })}>
                  Copy Meal
                </button>
              )}
            </div>
          </section>
        );
      })}

      <section className="card p-4">
        <div className="flex items-center justify-between">
          <h2 className="display text-2xl">Water</h2>
          <p className="font-bold">{data.client.water_target_oz ? `${Math.round(data.water_oz)} / ${data.client.water_target_oz} oz` : `${Math.round(data.water_oz)} oz`}</p>
        </div>
        <div className="mt-3 h-3 overflow-hidden rounded-full bg-cream">
          <div
            className="h-full rounded-full bg-[#7eb6d9]"
            style={{ width: `${data.client.water_target_oz ? Math.min(100, (data.water_oz / data.client.water_target_oz) * 100) : 0}%` }}
          />
        </div>
        {mode === "client" && (
          <div className="mt-3 grid grid-cols-3 gap-2">
            {[8, 16, 24].map((oz) => (
              <button
                key={oz}
                className="btn btn-ghost"
                onClick={() =>
                  void api("/api/water", {
                    method: "POST",
                    body: JSON.stringify({ client_id: clientId, logged_on: data.day, ounces: data.water_oz + oz }),
                  }).then(() => load(data.day))
                }
              >
                +{oz} oz
              </button>
            ))}
          </div>
        )}
      </section>

      {(data.day_note || data.client.nutrition_notes) && mode === "client" && (
        <section className="card p-4">
          <h2 className="display text-2xl">Coach notes</h2>
          {data.client.nutrition_notes && <p className="mt-2 text-sm">{data.client.nutrition_notes}</p>}
          {data.day_note && <p className="mt-2 text-sm text-muted">{data.day_note}</p>}
        </section>
      )}

      {mode === "client" && (
        <ClientMacroPanel
          clientId={clientId}
          canEdit={!diary.client.assigned_trainer_id || Boolean(diary.client.can_edit_own_macros)}
          pending={diary.pending_macro_request ?? null}
          onSaved={() => void load(diary.day)}
        />
      )}

      {mode === "coach" && showCoachTools && (
        <CoachMacroControls clientId={clientId} onSaved={() => void load(diary.day)} />
      )}

      {mode === "coach" && showCoachTools && (
        <CoachNutritionTools
          clientId={clientId}
          day={data.day}
          note={data.day_note}
          standing={data.client.nutrition_notes}
          onSaved={() => load(data.day)}
        />
      )}

      {copy && (
        <CopyDialog
          clientId={clientId}
          fromDay={data.day}
          meal={copy.kind === "meal" ? copy.meal : null}
          onClose={() => setCopy(null)}
          onCopied={(targetDay) => {
            setCopy(null);
            void load(targetDay);
          }}
        />
      )}

      {editing && (
        <EditFoodDialog
          log={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            const mealName = normalizeMeal(editing.meal_type) ?? "Meal 1";
            setEditing(null);
            void refreshAfterLog(mealName);
          }}
        />
      )}

      {meal && (
        <AddFoodModal
          clientId={clientId}
          day={data.day}
          meal={meal}
          recent={data.recent}
          frequent={data.frequent}
          onClose={() => setMeal(null)}
          onAdded={() => {
            const loggedMeal = meal;
            setMeal(null);
            void refreshAfterLog(loggedMeal);
          }}
        />
      )}
    </div>
  );
}

export function CoachNutritionTools({
  clientId,
  day,
  note,
  standing,
  onSaved,
}: {
  clientId: string;
  day: string;
  note: string;
  standing: string;
  onSaved: () => void;
}) {
  const [dayNote, setDayNote] = useState(note);
  const [standingNote, setStandingNote] = useState(standing);

  useEffect(() => {
    setDayNote(note);
    setStandingNote(standing);
    if (!note && !standing) {
      void api<DiaryPayload>(`/api/nutrition?clientId=${clientId}&date=${day}`).then((payload) => {
        setDayNote(payload.day_note);
        setStandingNote(payload.client.nutrition_notes);
      });
    }
  }, [clientId, note, standing, day]);

  return (
    <div className="space-y-4">
      <section className="card space-y-3 p-4">
        <MacroWeekEditor clientId={clientId} saveLabel="Save macros" onSaved={onSaved} />
      </section>
      <section className="card space-y-3 p-4">
        <h2 className="display text-2xl">Nutrition notes</h2>
        <textarea className="field min-h-20" value={standingNote} onChange={(e) => setStandingNote(e.target.value)} placeholder="Standing nutrition notes" />
        <textarea className="field min-h-20" value={dayNote} onChange={(e) => setDayNote(e.target.value)} placeholder="Notes for this day" />
        <button
          className="btn btn-blush"
          onClick={() =>
            void Promise.all([
              api(`/api/clients/${clientId}`, { method: "PATCH", body: JSON.stringify({ nutrition_notes: standingNote }) }),
              api("/api/nutrition-notes", { method: "POST", body: JSON.stringify({ client_id: clientId, logged_on: day, body: dayNote }) }),
            ]).then(onSaved)
          }
        >
          Save nutrition notes
        </button>
      </section>
    </div>
  );
}

function CopyDialog({
  clientId,
  fromDay,
  meal,
  onClose,
  onCopied,
}: {
  clientId: string;
  fromDay: string;
  meal: (typeof MEALS)[number] | null;
  onClose: () => void;
  onCopied: (targetDay: string) => void;
}) {
  const today = studioToday();
  const tomorrow = shiftDate(today, 1);
  const [targetDay, setTargetDay] = useState(today);
  const [targetMeal, setTargetMeal] = useState<(typeof MEALS)[number]>(meal ?? "Meal 1");
  const [message, setMessage] = useState("");

  async function copyTo(day: string, sourceDay = fromDay) {
    setMessage("");
    try {
      if (meal) {
        await api("/api/nutrition/copy-meal", {
          method: "POST",
          body: JSON.stringify({
            client_id: clientId,
            from_day: sourceDay,
            to_day: day,
            meal_type: meal,
            to_meal: targetMeal,
          }),
        });
      } else {
        await api("/api/nutrition/copy-day", {
          method: "POST",
          body: JSON.stringify({ client_id: clientId, from_day: sourceDay, to_day: day }),
        });
      }
      onCopied(day);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Could not copy");
    }
  }

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/40 p-4 sm:items-center">
      <div className="card w-full max-w-md space-y-3 p-4">
        <h2 className="display text-2xl">{meal ? `Copy ${meal}` : "Copy Day"}</h2>
        <p className="text-sm text-muted">
          {meal ? `Copy ${meal} from this day to another day and meal.` : "Copy every meal from this day to another date."}
        </p>
        <div className="flex flex-wrap gap-2">
          <button className={`btn ${targetDay === today ? "btn-primary" : "btn-ghost"}`} type="button" onClick={() => setTargetDay(today)}>Today</button>
          <button className={`btn ${targetDay === tomorrow ? "btn-primary" : "btn-ghost"}`} type="button" onClick={() => setTargetDay(tomorrow)}>Tomorrow</button>
        </div>
        <label className="grid gap-1 text-sm font-bold">
          Date
          <input className="field" type="date" value={targetDay} onChange={(e) => setTargetDay(e.target.value)} />
        </label>
        {meal && (
          <label className="grid gap-1 text-sm font-bold">
            Meal
            <select className="field" value={targetMeal} onChange={(e) => setTargetMeal(e.target.value as (typeof MEALS)[number])}>
              {MEALS.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
        )}
        {message && <p className="text-sm text-[#9b2c2c]">{message}</p>}
        <button className="btn btn-primary w-full" type="button" onClick={() => void copyTo(targetDay)}>
          Copy
        </button>
        {!meal && (
          <button className="btn btn-ghost w-full" type="button" onClick={() => void copyTo(fromDay, shiftDate(fromDay, -1))}>
            Copy yesterday into this day
          </button>
        )}
        <button className="btn btn-ghost w-full" type="button" onClick={onClose}>Cancel</button>
      </div>
    </div>
  );
}

function EditFoodDialog({
  log,
  onClose,
  onSaved,
}: {
  log: Log;
  onClose: () => void;
  onSaved: () => void;
}) {
  const initialUnit = (AMOUNT_UNITS as readonly string[]).includes(log.logged_unit || "")
    ? (log.logged_unit as (typeof AMOUNT_UNITS)[number])
    : "serving";
  const [amount, setAmount] = useState(String(log.logged_amount ?? log.servings ?? 1));
  const [unit, setUnit] = useState<(typeof AMOUNT_UNITS)[number]>(initialUnit);
  const [meal, setMeal] = useState(normalizeMeal(log.meal_type) ?? "Meal 1");
  const [error, setError] = useState("");
  const basisFood = {
    serving_qty: log.serving_qty,
    serving_unit: log.serving_unit,
    serving_grams: log.serving_grams,
    serving_ml: log.serving_ml,
  };
  const previousAmount = Number(log.logged_amount ?? log.servings ?? 1) || 1;
  const previousUnit = log.logged_unit || "serving";
  const previousMultiplier = servingMultiplier(previousAmount, previousUnit, basisFood) || 1;
  const nextAmount = Number(amount) || 0;
  const nextMultiplier = servingMultiplier(nextAmount, unit, basisFood);
  const factor = previousMultiplier > 0 ? nextMultiplier / previousMultiplier : nextMultiplier;
  const scaled = {
    calories: round1(Number(log.calories) * factor),
    protein: round1(Number(log.protein) * factor),
    carbs: round1(Number(log.carbs) * factor),
    fats: round1(Number(log.fats) * factor),
    ...scaleMicros(log as unknown as Record<string, unknown>, factor, 1),
  };
  const basis = servingBasis(basisFood);

  async function save() {
    setError("");
    try {
      await api(`/api/nutrition/${log.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          meal_type: meal,
          logged_amount: nextAmount,
          logged_unit: unit,
          servings: nextAmount,
          serving_qty: log.serving_qty,
          serving_unit: log.serving_unit,
          serving_grams: basis.grams,
          serving_ml: basis.ml,
          ...scaled,
        }),
      });
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update that food");
    }
  }

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/40 p-4 sm:items-center">
      <div className="card w-full max-w-md space-y-3 p-4">
        <h2 className="display text-2xl">Edit {log.food_name}</h2>
        <div className="grid grid-cols-[1fr_140px] gap-2">
          <label className="text-sm font-bold">
            Amount
            <input className="field mt-1" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </label>
          <label className="text-sm font-bold">
            Unit
            <select className="field mt-1" value={unit} onChange={(e) => setUnit(e.target.value as (typeof AMOUNT_UNITS)[number])}>
              {availableUnits(basisFood).map((item) => (
                <option key={item} value={item}>{unitLabel(item, basisFood)}</option>
              ))}
            </select>
          </label>
        </div>
        <label className="grid gap-1 text-sm font-bold">
          Meal
          <select className="field" value={meal} onChange={(e) => setMeal(e.target.value as (typeof MEALS)[number])}>
            {MEALS.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
        <p className="text-sm font-bold">
          {scaled.calories} kcal · {scaled.protein}p · {scaled.carbs}c · {scaled.fats}f · {scaled.fiber}g fiber · {scaled.sodium_mg}mg sodium
        </p>
        {error && <p className="text-sm text-[#9b2c2c]">{error}</p>}
        <button className="btn btn-primary w-full" type="button" onClick={() => void save()}>Save changes</button>
        <button className="btn btn-ghost w-full" type="button" onClick={onClose}>Cancel</button>
      </div>
    </div>
  );
}

function AddFoodModal({
  clientId,
  day,
  meal,
  recent,
  frequent,
  onClose,
  onAdded,
}: {
  clientId: string;
  day: string;
  meal: string;
  recent: FoodHit[];
  frequent: FoodHit[];
  onClose: () => void;
  onAdded: () => void;
}) {
  const [tab, setTab] = useState<"search" | "recent" | "frequent" | "apf" | "customfoods" | "quick" | "custom" | "link">("search");
  const [library, setLibrary] = useState<FoodHit[]>([]);
  const [queue, setQueue] = useState<QueuedFood[]>([]);
  const [queueOpen, setQueueOpen] = useState(false);
  const [logging, setLogging] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [linkMessage, setLinkMessage] = useState("");
  const [custom, setCustom] = useState({
    name: "",
    serving_qty: "1",
    serving_unit: "serving",
    calories: "",
    protein: "",
    carbs: "",
    fats: "",
    fiber: "",
    sodium_mg: "",
    sugar: "",
    saturated_fat: "",
    cholesterol_mg: "",
    potassium_mg: "",
    calcium_mg: "",
    iron_mg: "",
    vitamin_d_mcg: "",
    source_url: "",
  });
  const [query, setQuery] = useState("");
  const [local, setLocal] = useState<FoodHit[]>([]);
  const [external, setExternal] = useState<FoodHit[]>([]);
  const [searchingRemote, setSearchingRemote] = useState(false);
  const [selected, setSelected] = useState<FoodHit | null>(null);
  const [servings, setServings] = useState("1");
  const [unit, setUnit] = useState<(typeof AMOUNT_UNITS)[number]>("serving");
  useEffect(() => {
    setUnit("serving");
    setServings("1");
  }, [selected?.id, selected?.name]);
  const [quick, setQuick] = useState({
    name: "",
    calories: "",
    protein: "",
    carbs: "",
    fats: "",
    fiber: "",
    sodium_mg: "",
    sugar: "",
    saturated_fat: "",
    cholesterol_mg: "",
    potassium_mg: "",
    calcium_mg: "",
    iron_mg: "",
    vitamin_d_mcg: "",
  });

  useEffect(() => {
    const handle = setTimeout(() => {
      void api<FoodHit[]>(`/api/food-library?q=${encodeURIComponent(query)}`).then(setLocal);
      if (query.trim().length >= 2) {
        setSearchingRemote(true);
        void api<{ foods: FoodHit[] }>(`/api/food-search?q=${encodeURIComponent(query)}`)
          .then((result) => setExternal(result.foods))
          .catch(() => setExternal([]))
          .finally(() => setSearchingRemote(false));
      } else {
        setExternal([]);
        setSearchingRemote(false);
      }
    }, 120);
    return () => clearTimeout(handle);
  }, [query]);

  const amount = Number(servings) || 0;
  const baseServings = selected?.servings && selected.food_name ? selected.servings : 1;
  const multiplier = selected ? servingMultiplier(amount, unit, selected) / baseServings : 0;
  const basis = selected ? servingBasis(selected) : { grams: null, ml: null };
  const scaled = selected
    ? {
        calories: round1(Number(selected.calories) * multiplier),
        protein: round1(Number(selected.protein) * multiplier),
        carbs: round1(Number(selected.carbs) * multiplier),
        fats: round1(Number(selected.fats) * multiplier),
        ...scaleMicros(selected as unknown as Record<string, unknown>, multiplier, 1),
      }
    : null;

  async function addSelected() {
    if (!selected || !scaled) return;
    await api("/api/nutrition", {
      method: "POST",
      body: JSON.stringify({
        client_id: clientId,
        logged_on: day,
        meal_type: meal,
        food_name: selected.name || selected.food_name,
        food_id: selected.id && !String(selected.id).startsWith("off-") ? selected.id : null,
        serving_qty: selected.serving_qty ?? 1,
        serving_unit: selected.serving_unit ?? "serving",
        servings: amount,
        logged_amount: amount,
        logged_unit: unit,
        serving_grams: basis.grams,
        serving_ml: basis.ml,
        ...scaled,
      }),
    });
    onAdded();
  }

  async function saveCustomFood() {
    setLinkMessage("");
    try {
    const saved = await api<{ id: string; name: string }>("/api/foods", {
      method: "POST",
      body: JSON.stringify({
        client_id: clientId,
        food_name: custom.name,
        serving_qty: custom.serving_qty,
        serving_unit: custom.serving_unit,
        calories: custom.calories,
        protein: custom.protein,
        carbs: custom.carbs,
        fats: custom.fats,
        fiber: custom.fiber,
        sodium_mg: custom.sodium_mg,
        sugar: custom.sugar,
        saturated_fat: custom.saturated_fat,
        cholesterol_mg: custom.cholesterol_mg,
        potassium_mg: custom.potassium_mg,
        calcium_mg: custom.calcium_mg,
        iron_mg: custom.iron_mg,
        vitamin_d_mcg: custom.vitamin_d_mcg,
        source_url: custom.source_url,
      }),
    });
    setQuery(saved.name);
    setTab("search");
    setLocal(await api<FoodHit[]>(`/api/food-library?q=${encodeURIComponent(saved.name)}`));
    } catch (err) {
      setLinkMessage(err instanceof Error ? err.message : "Could not save that food");
    }
  }

  async function importFromLink() {
    setLinkMessage("");
    try {
      const result = await api<{
        ok: boolean;
        message: string;
        food: {
          name: string;
          serving_qty: number;
          serving_unit: string;
          calories: number;
          protein: number;
          carbs: number;
          fats: number;
          fiber: number;
          sodium_mg: number;
          sugar: number;
          saturated_fat: number;
          cholesterol_mg: number;
          source_url: string;
        };
      }>("/api/nutrition/foods/import-url", {
        method: "POST",
        body: JSON.stringify({ url: linkUrl }),
      });
      setCustom({
        name: result.food.name,
        serving_qty: String(result.food.serving_qty || 1),
        serving_unit: result.food.serving_unit || "serving",
        calories: String(result.food.calories || ""),
        protein: String(result.food.protein || ""),
        carbs: String(result.food.carbs || ""),
        fats: String(result.food.fats || ""),
        fiber: String(result.food.fiber || ""),
        sodium_mg: String(result.food.sodium_mg || ""),
        sugar: String(result.food.sugar || ""),
        saturated_fat: String(result.food.saturated_fat || ""),
        cholesterol_mg: String(result.food.cholesterol_mg || ""),
        potassium_mg: "",
        calcium_mg: "",
        iron_mg: "",
        vitamin_d_mcg: "",
        source_url: result.food.source_url || linkUrl,
      });
      setLinkMessage(result.message);
      setTab("custom");
    } catch (err) {
      setLinkMessage(err instanceof Error ? err.message : "Could not import that link");
    }
  }

  async function addQuick() {
    await api("/api/nutrition", {
      method: "POST",
      body: JSON.stringify({
        client_id: clientId,
        logged_on: day,
        meal_type: meal,
        food_name: quick.name.trim() || "Quick add",
        quick_add: true,
        serving_qty: 1,
        serving_unit: "serving",
        servings: 1,
        ...quick,
      }),
    });
    onAdded();
  }

  useEffect(() => {
    if (tab !== "apf" && tab !== "customfoods") return;
    void api<FoodHit[]>("/api/food-library").then(setLibrary).catch(() => setLibrary([]));
  }, [tab]);

  const apfFoods = library.filter((food) => matchesApfFood(food.name || food.food_name || ""));
  const customFoods = library.filter((food) => /custom/i.test(food.category || ""));
  const list = tab === "recent" ? recent : tab === "frequent" ? frequent : tab === "apf" ? apfFoods : tab === "customfoods" ? customFoods : [...local, ...external];
  const queueTotals = queue.reduce(
    (sum, item) => ({
      calories: sum.calories + item.calories,
      protein: sum.protein + item.protein,
      carbs: sum.carbs + item.carbs,
      fats: sum.fats + item.fats,
    }),
    { calories: 0, protein: 0, carbs: 0, fats: 0 },
  );

  function queueFood(food: FoodHit, amountValue = Number(food.servings || 1), unitValue: (typeof AMOUNT_UNITS)[number] = "serving") {
    const scaledFood = scaleFood(food, amountValue, unitValue);
    setQueue((current) => [
      ...current,
      {
        key: `${food.id ?? food.name ?? food.food_name}-${Date.now()}-${current.length}`,
        food,
        amount: amountValue,
        unit: unitValue,
        ...scaledFood,
      },
    ]);
  }

  async function logQueue() {
    if (!queue.length) return;
    setLogging(true);
    try {
      await api("/api/nutrition/batch", {
        method: "POST",
        body: JSON.stringify({
          client_id: clientId,
          logged_on: day,
          meal_type: meal,
          foods: queue.map((item) => ({
            food_name: item.food.name || item.food.food_name,
            food_id: item.food.id && !String(item.food.id).startsWith("off-") ? item.food.id : null,
            serving_qty: item.food.serving_qty ?? 1,
            serving_unit: item.food.serving_unit ?? "serving",
            servings: item.amount,
            logged_amount: item.amount,
            logged_unit: item.unit,
            serving_grams: servingBasis(item.food).grams,
            serving_ml: servingBasis(item.food).ml,
            calories: item.calories,
            protein: item.protein,
            carbs: item.carbs,
            fats: item.fats,
            fiber: item.fiber,
            sodium_mg: item.sodium_mg,
            sugar: item.sugar,
            saturated_fat: item.saturated_fat,
            cholesterol_mg: item.cholesterol_mg,
            potassium_mg: item.potassium_mg,
            calcium_mg: item.calcium_mg,
            iron_mg: item.iron_mg,
            vitamin_d_mcg: item.vitamin_d_mcg,
          })),
        }),
      });
      onAdded();
    } finally {
      setLogging(false);
    }
  }

  return (
    <div className="fixed inset-0 z-40 flex items-end bg-black/40 p-3 sm:items-center sm:justify-center">
      <div className={`card max-h-[88dvh] w-full max-w-lg overflow-y-auto p-4 ${queue.length ? "pb-36" : ""}`}>
        <div className="flex items-center justify-between">
          <h2 className="display text-2xl">Add to {meal}</h2>
          <button className="btn btn-ghost" onClick={onClose}>Close</button>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {(["search", "recent", "frequent", "apf", "customfoods", "quick"] as const).map((item) => (
            <button key={item} className={`btn px-3 text-sm ${tab === item ? "btn-primary" : "btn-ghost"}`} onClick={() => { setTab(item); setSelected(null); }}>
              {item === "search" ? "Search" : item === "recent" ? "Recent" : item === "frequent" ? "Frequent" : item === "apf" ? "APF Food List" : item === "customfoods" ? "Custom foods" : "Quick Add"}
            </button>
          ))}
        </div>
        <button className="btn btn-ghost mt-3 w-full" type="button">
          Barcode Scanner (Phase 2)
        </button>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button className={`btn ${tab === "custom" ? "btn-primary" : "btn-ghost"}`} type="button" onClick={() => setTab("custom")}>
            Create Custom Food
          </button>
          <button className={`btn ${tab === "link" ? "btn-primary" : "btn-ghost"}`} type="button" onClick={() => setTab("link")}>
            Add Food from Link
          </button>
        </div>

        {tab === "link" ? (
          <div className="mt-3 grid gap-2">
            <input className="field" placeholder="https://example.com/food" value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} />
            <button className="btn btn-primary" type="button" onClick={() => void importFromLink()}>Fetch nutrition facts</button>
            {linkMessage && <p className="text-sm text-muted">{linkMessage}</p>}
          </div>
        ) : tab === "custom" ? (
          <div className="mt-3 grid gap-2">
            {linkMessage && <p className="text-sm text-muted">{linkMessage}</p>}
            <input className="field" placeholder="Food name" value={custom.name} onChange={(e) => setCustom({ ...custom, name: e.target.value })} />
            <input className="field" placeholder="Serving qty" value={custom.serving_qty} onChange={(e) => setCustom({ ...custom, serving_qty: e.target.value })} />
            <input className="field" placeholder="Serving unit" value={custom.serving_unit} onChange={(e) => setCustom({ ...custom, serving_unit: e.target.value })} />
            <input className="field" placeholder="Calories" value={custom.calories} onChange={(e) => setCustom({ ...custom, calories: e.target.value })} />
            <input className="field" placeholder="Protein" value={custom.protein} onChange={(e) => setCustom({ ...custom, protein: e.target.value })} />
            <input className="field" placeholder="Carbs" value={custom.carbs} onChange={(e) => setCustom({ ...custom, carbs: e.target.value })} />
            <input className="field" placeholder="Fat" value={custom.fats} onChange={(e) => setCustom({ ...custom, fats: e.target.value })} />
            <input className="field" placeholder="Fiber g" value={custom.fiber} onChange={(e) => setCustom({ ...custom, fiber: e.target.value })} />
            <input className="field" placeholder="Sodium mg" value={custom.sodium_mg} onChange={(e) => setCustom({ ...custom, sodium_mg: e.target.value })} />
            <input className="field" placeholder="Sugar g" value={custom.sugar} onChange={(e) => setCustom({ ...custom, sugar: e.target.value })} />
            <input className="field" placeholder="Saturated fat g" value={custom.saturated_fat} onChange={(e) => setCustom({ ...custom, saturated_fat: e.target.value })} />
            <button className="btn btn-primary" type="button" onClick={() => void saveCustomFood()}>Save to studio food library</button>
          </div>
        ) : tab === "quick" ? (
          <div className="mt-3 grid gap-2">
            <input className="field" placeholder="Food name" value={quick.name} onChange={(e) => setQuick({ ...quick, name: e.target.value })} />
            <input className="field" placeholder="Calories" value={quick.calories} onChange={(e) => setQuick({ ...quick, calories: e.target.value })} />
            <input className="field" placeholder="Protein" value={quick.protein} onChange={(e) => setQuick({ ...quick, protein: e.target.value })} />
            <input className="field" placeholder="Carbs" value={quick.carbs} onChange={(e) => setQuick({ ...quick, carbs: e.target.value })} />
            <input className="field" placeholder="Fat" value={quick.fats} onChange={(e) => setQuick({ ...quick, fats: e.target.value })} />
            <input className="field" placeholder="Fiber g" value={quick.fiber} onChange={(e) => setQuick({ ...quick, fiber: e.target.value })} />
            <input className="field" placeholder="Sodium mg" value={quick.sodium_mg} onChange={(e) => setQuick({ ...quick, sodium_mg: e.target.value })} />
            <input className="field" placeholder="Sugar g" value={quick.sugar} onChange={(e) => setQuick({ ...quick, sugar: e.target.value })} />
            <input className="field" placeholder="Saturated fat g" value={quick.saturated_fat} onChange={(e) => setQuick({ ...quick, saturated_fat: e.target.value })} />
            <input className="field" placeholder="Cholesterol mg" value={quick.cholesterol_mg} onChange={(e) => setQuick({ ...quick, cholesterol_mg: e.target.value })} />
            <input className="field" placeholder="Potassium mg" value={quick.potassium_mg} onChange={(e) => setQuick({ ...quick, potassium_mg: e.target.value })} />
            <input className="field" placeholder="Calcium mg" value={quick.calcium_mg} onChange={(e) => setQuick({ ...quick, calcium_mg: e.target.value })} />
            <input className="field" placeholder="Iron mg" value={quick.iron_mg} onChange={(e) => setQuick({ ...quick, iron_mg: e.target.value })} />
            <input className="field" placeholder="Vitamin D mcg" value={quick.vitamin_d_mcg} onChange={(e) => setQuick({ ...quick, vitamin_d_mcg: e.target.value })} />
            <button className="btn btn-primary" onClick={() => void addQuick()}>Add quick entry</button>
          </div>
        ) : (
          <>
            {tab === "search" && (
              <input className="field mt-3" placeholder="Search foods, staples, grocery, restaurant" value={query} onChange={(e) => setQuery(e.target.value)} />
            )}
            {tab === "search" && (
              <p className="mt-2 text-xs text-muted">
                Studio library loads instantly. {searchingRemote ? "Checking Open Food Facts…" : external.length ? `${external.length} more from Open Food Facts.` : "Open Food Facts is used when the studio library needs a wider match."}
              </p>
            )}
            <div className="mt-3 max-h-56 space-y-2 overflow-y-auto">
              {list.map((food, index) => (
                <div
                  key={`${food.id ?? food.food_name ?? food.name}-${index}`}
                  className={`flex items-center gap-2 rounded-2xl px-3 py-3 ${selected === food ? "bg-blush" : "bg-cream"}`}
                >
                  <button
                    type="button"
                    className="min-w-0 flex-1 text-left"
                    onClick={() => {
                      setSelected(food);
                      setServings(String(food.servings || 1));
                      setUnit("serving");
                    }}
                  >
                    <p className="font-bold">{food.name || food.food_name}</p>
                    <p className="text-xs text-muted">
                      {food.category || "Logged food"} · {food.serving_qty ?? 1} {food.serving_unit ?? "serving"} · {Math.round(Number(food.calories))} kcal
                    </p>
                  </button>
                  <button
                    className="btn btn-primary shrink-0 px-3"
                    type="button"
                    aria-label={`Add ${food.name || food.food_name} to selection`}
                    onClick={() => queueFood(food)}
                  >
                    +
                  </button>
                </div>
              ))}
            </div>
            {selected && scaled && (
              <div className="mt-3 rounded-2xl bg-cream p-3">
                <div className="grid grid-cols-[1fr_140px] gap-2">
                  <label className="text-sm font-bold">
                    Amount
                    <input className="field mt-1" inputMode="decimal" value={servings} onChange={(e) => setServings(e.target.value)} />
                  </label>
                  <label className="text-sm font-bold">
                    Unit
                    <select className="field mt-1" value={unit} onChange={(e) => setUnit(e.target.value as (typeof AMOUNT_UNITS)[number])}>
                      {availableUnits(selected).map((item) => (
                        <option key={item} value={item}>{unitLabel(item, selected)}</option>
                      ))}
                    </select>
                  </label>
                </div>
                <p className="mt-2 text-sm">
                  {formatLoggedAmount(amount || 0, unit)}
                </p>
                <p className="font-bold">
                  {scaled.calories} kcal · {scaled.protein}p · {scaled.carbs}c · {scaled.fats}f · {scaled.fiber}g fiber · {scaled.sodium_mg}mg sodium
                </p>
                <button className="btn btn-primary mt-3 w-full" onClick={() => void addSelected()}>Add food</button>
                <button
                  className="btn btn-blush mt-2 w-full"
                  type="button"
                  onClick={() => {
                    if (!selected) return;
                    queueFood(selected, amount || 1, unit);
                    setSelected(null);
                  }}
                >
                  Add to selection
                </button>
              </div>
            )}
          </>
        )}
        {queue.length > 0 ? (
          <div className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-lg rounded-[24px] border border-[#111111]/10 bg-[#F6F2EC] p-3 shadow-lg">
            <button className="w-full text-left" type="button" onClick={() => setQueueOpen((value) => !value)}>
              <p className="text-sm font-bold text-[#111111]">
                {queue.length} food{queue.length === 1 ? "" : "s"} selected · {Math.round(queueTotals.calories)} kcal · P {Math.round(queueTotals.protein)}g · C {Math.round(queueTotals.carbs)}g · F {Math.round(queueTotals.fats)}g
              </p>
            </button>
            {queueOpen ? (
              <div className="mt-2 max-h-40 space-y-2 overflow-y-auto">
                {queue.map((item) => (
                  <div key={item.key} className="rounded-2xl bg-white px-3 py-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold">{item.food.name || item.food.food_name}</p>
                        <p className="text-xs text-muted">{formatLoggedAmount(item.amount, item.unit)} · {Math.round(item.calories)} kcal</p>
                      </div>
                      <button className="text-xs font-bold" type="button" onClick={() => setQueue((current) => current.filter((row) => row.key !== item.key))}>
                        Remove
                      </button>
                    </div>
                    <label className="mt-2 grid gap-1 text-xs font-bold">
                      Servings
                      <input
                        className="field"
                        inputMode="decimal"
                        value={String(item.amount)}
                        onChange={(e) => {
                          const nextAmount = Number(e.target.value) || 0;
                          const scaledFood = scaleFood(item.food, nextAmount, item.unit);
                          setQueue((current) => current.map((row) => (row.key === item.key ? { ...row, amount: nextAmount, ...scaledFood } : row)));
                        }}
                      />
                    </label>
                  </div>
                ))}
              </div>
            ) : null}
            <button className="btn btn-primary mt-2 w-full" type="button" disabled={logging} onClick={() => void logQueue()}>
              Log {queue.length} food{queue.length === 1 ? "" : "s"}
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function Eq({ label, value, emphasize = false }: { label: string; value: number; emphasize?: boolean }) {
  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-[0.12em] text-muted">{label}</p>
      <p className={`display ${emphasize ? "text-4xl" : "text-2xl"}`}>{value}</p>
    </div>
  );
}

function sumLogs(logs: Log[]) {
  return logs.reduce(
    (sum, log) => {
      const micros = readMicros(log as unknown as Record<string, unknown>);
      return {
        calories: sum.calories + Number(log.calories),
        protein: sum.protein + Number(log.protein),
        carbs: sum.carbs + Number(log.carbs),
        fats: sum.fats + Number(log.fats),
        fiber: sum.fiber + micros.fiber,
        sodium_mg: sum.sodium_mg + micros.sodium_mg,
        sugar: sum.sugar + micros.sugar,
        saturated_fat: sum.saturated_fat + micros.saturated_fat,
        cholesterol_mg: sum.cholesterol_mg + micros.cholesterol_mg,
        potassium_mg: sum.potassium_mg + micros.potassium_mg,
        calcium_mg: sum.calcium_mg + micros.calcium_mg,
        iron_mg: sum.iron_mg + micros.iron_mg,
        vitamin_d_mcg: sum.vitamin_d_mcg + micros.vitamin_d_mcg,
      };
    },
    {
      calories: 0,
      protein: 0,
      carbs: 0,
      fats: 0,
      fiber: 0,
      sodium_mg: 0,
      sugar: 0,
      saturated_fat: 0,
      cholesterol_mg: 0,
      potassium_mg: 0,
      calcium_mg: 0,
      iron_mg: 0,
      vitamin_d_mcg: 0,
    },
  );
}

const MICRO_LABELS: Record<MicroField, { label: string; unit: string; kind: "limit" | "goal" }> = {
  fiber: { label: "Fiber", unit: "g", kind: "goal" },
  sodium_mg: { label: "Sodium", unit: "mg", kind: "limit" },
  sugar: { label: "Sugar", unit: "g", kind: "limit" },
  saturated_fat: { label: "Saturated fat", unit: "g", kind: "limit" },
  cholesterol_mg: { label: "Cholesterol", unit: "mg", kind: "limit" },
  potassium_mg: { label: "Potassium", unit: "mg", kind: "goal" },
  calcium_mg: { label: "Calcium", unit: "mg", kind: "goal" },
  iron_mg: { label: "Iron", unit: "mg", kind: "goal" },
  vitamin_d_mcg: { label: "Vitamin D", unit: "mcg", kind: "goal" },
};

function MicrosSection({
  client,
  totals,
  mode,
  clientId,
  onSaved,
}: {
  client: DiaryPayload["client"];
  totals: ReturnType<typeof sumLogs>;
  mode: "client" | "coach";
  clientId: string;
  onSaved: () => void;
}) {
  const [watch, setWatch] = useState({
    sodium_limit_mg: String(client.sodium_limit_mg ?? 2300),
    sugar_limit_g: client.sugar_limit_g == null ? "" : String(client.sugar_limit_g),
    saturated_fat_limit_g: client.saturated_fat_limit_g == null ? "" : String(client.saturated_fat_limit_g),
    cholesterol_limit_mg: client.cholesterol_limit_mg == null ? "" : String(client.cholesterol_limit_mg),
    potassium_goal_mg: client.potassium_goal_mg == null ? "" : String(client.potassium_goal_mg),
    calcium_goal_mg: client.calcium_goal_mg == null ? "" : String(client.calcium_goal_mg),
    iron_goal_mg: client.iron_goal_mg == null ? "" : String(client.iron_goal_mg),
    vitamin_d_goal_mcg: client.vitamin_d_goal_mcg == null ? "" : String(client.vitamin_d_goal_mcg),
  });
  const targets: Record<MicroField, number | null> = {
    fiber: null,
    sodium_mg: Number(client.sodium_limit_mg ?? 2300),
    sugar: client.sugar_limit_g == null ? null : Number(client.sugar_limit_g),
    saturated_fat: client.saturated_fat_limit_g == null ? null : Number(client.saturated_fat_limit_g),
    cholesterol_mg: client.cholesterol_limit_mg == null ? null : Number(client.cholesterol_limit_mg),
    potassium_mg: client.potassium_goal_mg == null ? null : Number(client.potassium_goal_mg),
    calcium_mg: client.calcium_goal_mg == null ? null : Number(client.calcium_goal_mg),
    iron_mg: client.iron_goal_mg == null ? null : Number(client.iron_goal_mg),
    vitamin_d_mcg: client.vitamin_d_goal_mcg == null ? null : Number(client.vitamin_d_goal_mcg),
  };

  return (
    <section className="card space-y-3 p-4">
      <h2 className="display text-2xl">Sodium & Micronutrients</h2>
      <div className="space-y-2">
        {MICRO_FIELDS.filter((field) => field !== "fiber").map((field) => {
          const meta = MICRO_LABELS[field];
          const value = totals[field];
          const target = targets[field];
          const over = meta.kind === "limit" && target != null && value > target;
          return (
            <div key={field} className="flex items-center justify-between gap-3 rounded-2xl bg-cream px-3 py-2 text-sm">
              <span className="font-bold">{meta.label}</span>
              <span className={over ? "font-bold text-[#9a3b3b]" : ""}>
                {Math.round(value * 10) / 10}{meta.unit}
                {target != null ? ` / ${target}${meta.unit}` : ""}
              </span>
            </div>
          );
        })}
      </div>
      {mode === "coach" && (
        <div className="grid gap-2 sm:grid-cols-2">
          <label className="text-xs font-bold text-muted">Sodium limit mg
            <input className="field mt-1" type="number" value={watch.sodium_limit_mg} onChange={(e) => setWatch({ ...watch, sodium_limit_mg: e.target.value })} />
          </label>
          <label className="text-xs font-bold text-muted">Sugar limit g
            <input className="field mt-1" type="number" value={watch.sugar_limit_g} onChange={(e) => setWatch({ ...watch, sugar_limit_g: e.target.value })} />
          </label>
          <label className="text-xs font-bold text-muted">Saturated fat limit g
            <input className="field mt-1" type="number" value={watch.saturated_fat_limit_g} onChange={(e) => setWatch({ ...watch, saturated_fat_limit_g: e.target.value })} />
          </label>
          <label className="text-xs font-bold text-muted">Cholesterol limit mg
            <input className="field mt-1" type="number" value={watch.cholesterol_limit_mg} onChange={(e) => setWatch({ ...watch, cholesterol_limit_mg: e.target.value })} />
          </label>
          <label className="text-xs font-bold text-muted">Potassium goal mg
            <input className="field mt-1" type="number" value={watch.potassium_goal_mg} onChange={(e) => setWatch({ ...watch, potassium_goal_mg: e.target.value })} />
          </label>
          <label className="text-xs font-bold text-muted">Calcium goal mg
            <input className="field mt-1" type="number" value={watch.calcium_goal_mg} onChange={(e) => setWatch({ ...watch, calcium_goal_mg: e.target.value })} />
          </label>
          <label className="text-xs font-bold text-muted">Iron goal mg
            <input className="field mt-1" type="number" value={watch.iron_goal_mg} onChange={(e) => setWatch({ ...watch, iron_goal_mg: e.target.value })} />
          </label>
          <label className="text-xs font-bold text-muted">Vitamin D goal mcg
            <input className="field mt-1" type="number" value={watch.vitamin_d_goal_mcg} onChange={(e) => setWatch({ ...watch, vitamin_d_goal_mcg: e.target.value })} />
          </label>
          <button
            className="btn btn-primary sm:col-span-2"
            type="button"
            onClick={() =>
              void api(`/api/clients/${clientId}`, {
                method: "PATCH",
                body: JSON.stringify({
                  sodium_limit_mg: Number(watch.sodium_limit_mg || 2300),
                  sugar_limit_g: watch.sugar_limit_g === "" ? null : Number(watch.sugar_limit_g),
                  saturated_fat_limit_g: watch.saturated_fat_limit_g === "" ? null : Number(watch.saturated_fat_limit_g),
                  cholesterol_limit_mg: watch.cholesterol_limit_mg === "" ? null : Number(watch.cholesterol_limit_mg),
                  potassium_goal_mg: watch.potassium_goal_mg === "" ? null : Number(watch.potassium_goal_mg),
                  calcium_goal_mg: watch.calcium_goal_mg === "" ? null : Number(watch.calcium_goal_mg),
                  iron_goal_mg: watch.iron_goal_mg === "" ? null : Number(watch.iron_goal_mg),
                  vitamin_d_goal_mcg: watch.vitamin_d_goal_mcg === "" ? null : Number(watch.vitamin_d_goal_mcg),
                }),
              }).then(onSaved)
            }
          >
            Save watch targets
          </button>
        </div>
      )}
    </section>
  );
}

function servingLabel(servings: number, qty: number, unit: string) {
  const amount = Number(servings) || 1;
  const size = Number(qty) || 1;
  if (!unit || unit === "serving") return `${amount} serving${amount === 1 ? "" : "s"}`;
  return `${amount} × ${size} ${unit}`;
}

function shiftDate(iso: string, days: number) {
  const date = new Date(`${iso}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function round1(value: number) {
  return Math.round(value * 10) / 10;
}

type QueuedFood = {
  key: string;
  food: FoodHit;
  amount: number;
  unit: (typeof AMOUNT_UNITS)[number];
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  fiber: number;
  sodium_mg: number;
  sugar: number;
  saturated_fat: number;
  cholesterol_mg: number;
  potassium_mg: number;
  calcium_mg: number;
  iron_mg: number;
  vitamin_d_mcg: number;
};

function scaleFood(food: FoodHit, amount: number, unit: (typeof AMOUNT_UNITS)[number]) {
  const baseServings = food.servings && food.food_name ? food.servings : 1;
  const multiplier = servingMultiplier(amount, unit, food) / baseServings;
  return {
    calories: round1(Number(food.calories) * multiplier),
    protein: round1(Number(food.protein) * multiplier),
    carbs: round1(Number(food.carbs) * multiplier),
    fats: round1(Number(food.fats) * multiplier),
    ...scaleMicros(food as unknown as Record<string, unknown>, multiplier, 1),
  };
}

function matchesApfFood(name: string) {
  const normalized = name.toLowerCase();
  return APF_FOOD_SECTIONS.some((section) =>
    section.items.some((item) => {
      const token = item.toLowerCase().replace(/^all /, "");
      return normalized.includes(token) || token.includes(normalized);
    }),
  );
}
