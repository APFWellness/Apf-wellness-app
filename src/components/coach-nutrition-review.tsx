"use client";

import { useEffect, useMemo, useState } from "react";
import { CoachMacroControls } from "@/components/macro-controls";
import { MacroGoalHistory } from "@/components/macro-goal-history";
import { CoachNutritionTools, NutritionDiary } from "@/components/nutrition-diary";
import { api } from "@/lib/api";
import { addDays, formatStudioDate, studioToday } from "@/lib/dates";
import { macroStatus, normalizeVariance } from "@/lib/macro-variance";

type TrendDay = {
  day: string;
  logged: boolean;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  fiber: number;
  sodium_mg: number;
  calorie_target: number;
  protein_target: number;
  carb_target: number;
  fat_target: number;
  fiber_target: number;
  on_target: boolean;
  status: "empty" | "on" | "under" | "over";
};

type TrendsPayload = {
  days: number;
  start: string;
  end: string;
  days_logged: number;
  days_on_target: number;
  averages: {
    calories: number;
    protein: number;
    carbs: number;
    fats: number;
    fiber: number;
    sodium_mg: number;
  };
  series: TrendDay[];
  client: {
    name: string;
    macro_variance_mode?: string;
    macro_variance_value?: number;
    sodium_limit_mg?: number;
  };
};

const RANGES = [7, 14, 30] as const;

export function CoachNutritionReview({ clientId }: { clientId: string }) {
  const [section, setSection] = useState<"diary" | "targets">("diary");
  const [range, setRange] = useState<(typeof RANGES)[number]>(7);
  const [selectedDay, setSelectedDay] = useState(studioToday());
  const [trends, setTrends] = useState<TrendsPayload | null>(null);
  const [error, setError] = useState("");
  const [historyKey, setHistoryKey] = useState(0);

  function chartEnd(day: string, nextRange = range) {
    const today = studioToday();
    const start = addDays(today, 1 - nextRange);
    return day < start || day > today ? day : today;
  }

  async function loadTrends(nextRange = range, day = selectedDay) {
    const payload = await api<TrendsPayload>(
      `/api/nutrition/trends?clientId=${clientId}&days=${nextRange}&end=${chartEnd(day, nextRange)}`,
    );
    setTrends(payload);
  }

  useEffect(() => {
    void loadTrends(range, selectedDay).catch((err: Error) => setError(err.message));
  }, [clientId, range]);

  const variance = normalizeVariance(trends?.client.macro_variance_mode, trends?.client.macro_variance_value);
  const maxCalories = useMemo(() => {
    const values = (trends?.series ?? []).flatMap((row) => [row.calories, row.calorie_target]);
    return Math.max(1, ...values);
  }, [trends]);

  return (
    <div className="space-y-4">
      <div className="flex gap-2 overflow-x-auto">
        <button className={`btn ${section === "diary" ? "btn-primary" : "btn-ghost"}`} type="button" onClick={() => setSection("diary")}>
          Diary & Trends
        </button>
        <button className={`btn ${section === "targets" ? "btn-primary" : "btn-ghost"}`} type="button" onClick={() => setSection("targets")}>
          Targets & Settings
        </button>
      </div>

      {section === "targets" && (
        <div className="space-y-4">
          <CoachMacroControls clientId={clientId} onSaved={() => void loadTrends(range, selectedDay)} />
          <CoachNutritionTools
            clientId={clientId}
            day={selectedDay}
            note=""
            standing=""
            trainingWeekdays={[1, 2, 4, 5]}
            onSaved={() => {
              setHistoryKey((value) => value + 1);
              void loadTrends(range, selectedDay);
            }}
          />
          <MacroGoalHistory clientId={clientId} refreshKey={historyKey} />
        </div>
      )}

      {section === "diary" && (
        <>
          <section className="card space-y-4 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Compliance</p>
                <h2 className="display text-2xl">Calories & macros</h2>
              </div>
              <div className="flex rounded-full bg-cream p-1">
                {RANGES.map((item) => (
                  <button
                    key={item}
                    className={`tap rounded-full px-3 text-sm font-bold ${range === item ? "bg-charcoal text-white" : ""}`}
                    type="button"
                    onClick={() => setRange(item)}
                  >
                    {item}D
                  </button>
                ))}
              </div>
            </div>
            {error && <p className="text-sm text-[#9b2c2c]">{error}</p>}
            {!trends && !error && <p className="text-sm text-muted">Loading trends…</p>}
            {trends && (
              <>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <Avg label="Avg calories" value={`${Math.round(trends.averages.calories)}`} />
                  <Avg label="Avg protein" value={`${Math.round(trends.averages.protein)}g`} />
                  <Avg label="Avg carbs" value={`${Math.round(trends.averages.carbs)}g`} />
                  <Avg label="Avg fat" value={`${Math.round(trends.averages.fats)}g`} />
                  <Avg label="Avg fiber" value={`${Math.round(trends.averages.fiber)}g`} />
                  <Avg label="Avg sodium" value={`${Math.round(trends.averages.sodium_mg)}mg`} />
                  <Avg label="Days logged" value={`${trends.days_logged} / ${trends.days}`} />
                  <Avg label="Days on target" value={`${trends.days_on_target} / ${trends.days_logged || 0}`} />
                </div>
                <div className="flex items-end gap-1 overflow-x-auto pb-2">
                  {trends.series.map((row) => {
                    const height = Math.max(8, Math.round((row.calories / maxCalories) * 120));
                    const targetHeight = Math.max(8, Math.round((row.calorie_target / maxCalories) * 120));
                    const color =
                      row.status === "on" ? "bg-[#2f6f4e]" : row.status === "over" ? "bg-[#9a5b12]" : row.status === "under" ? "bg-[#c97b7b]" : "bg-line";
                    return (
                      <button
                        key={row.day}
                        className={`flex min-w-10 flex-1 flex-col items-center gap-1 rounded-2xl px-1 py-2 ${selectedDay === row.day ? "bg-cream" : ""}`}
                        type="button"
                        onClick={() => setSelectedDay(row.day)}
                        aria-label={`${formatStudioDate(row.day)} ${row.logged ? `${Math.round(row.calories)} calories` : "No log"}`}
                      >
                        <span className="relative flex h-[120px] w-full items-end justify-center">
                          <span className="absolute bottom-0 w-full border-t border-dashed border-charcoal/40" style={{ bottom: `${targetHeight}px` }} />
                          <span className={`w-3 rounded-full ${color}`} style={{ height }} />
                        </span>
                        <span className="text-[10px] font-bold text-muted">{formatStudioDate(row.day).split(",")[0]}</span>
                        <span className="text-[10px] text-muted">{row.day.slice(8)}</span>
                      </button>
                    );
                  })}
                </div>
                <p className="text-xs text-muted">
                  Green is within the client’s macro variance. Rose is under target. Amber is over target. Tap a day to open the full diary.
                </p>
                {selectedDay && trends.series.find((row) => row.day === selectedDay) && (
                  <DayMacroStrip
                    row={trends.series.find((row) => row.day === selectedDay)!}
                    variance={variance}
                  />
                )}
              </>
            )}
          </section>
          <NutritionDiary
            clientId={clientId}
            mode="coach"
            initialDay={selectedDay}
            showCoachTools={false}
            onDayChange={(day) => {
              setSelectedDay(day);
              void loadTrends(range, day).catch((err: Error) => setError(err.message));
            }}
          />
        </>
      )}
    </div>
  );
}

function Avg({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-cream px-3 py-2">
      <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted">{label}</p>
      <p className="display text-xl">{value}</p>
    </div>
  );
}

function DayMacroStrip({
  row,
  variance,
}: {
  row: TrendDay;
  variance: ReturnType<typeof normalizeVariance>;
}) {
  const items = [
    { label: "Calories", logged: row.calories, target: row.calorie_target, unit: "" },
    { label: "Protein", logged: row.protein, target: row.protein_target, unit: "g" },
    { label: "Carbs", logged: row.carbs, target: row.carb_target, unit: "g" },
    { label: "Fat", logged: row.fats, target: row.fat_target, unit: "g" },
  ];
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {items.map((item) => {
        const status = macroStatus(item.logged, item.target, variance, item.unit);
        return (
          <div key={item.label} className="rounded-2xl bg-cream px-3 py-2 text-sm">
            <p className="font-bold">{item.label}</p>
            <p>{Math.round(item.logged)} / {item.target}{item.unit}</p>
            <p className="text-xs text-muted">{row.logged ? status.detail : "No log"}</p>
          </div>
        );
      })}
    </div>
  );
}
