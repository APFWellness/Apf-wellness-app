"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useSession } from "@/components/session";
import { WeekSchedule } from "@/components/week-schedule";
import { macroStatus, normalizeVariance } from "@/lib/macro-variance";
import { api } from "@/lib/api";
import { formatStudioDate } from "@/lib/dates";

type TodayPayload = {
  today: string;
  client: {
    id: string;
    name: string;
    coach_name: string;
    program_name: string | null;
    calorie_target: number;
    protein_target: number;
    carb_target: number;
    fat_target: number;
    current_week: number;
    macro_variance_mode?: string;
    macro_variance_value?: number;
  };
  day_target?: {
    day_type: string;
    calorie_target: number;
    protein_target: number;
    carb_target: number;
    fat_target: number;
    fiber_target?: number;
  };
  workout: { id: string; name: string; focus: string; week_number: number; day_number: number; phase_name?: string | null } | null;
  optionalSaturday?: string;
  calendarLabel?: string;
  session: { id: string; status: string } | null;
  habits: { id: string; name: string; completed: boolean }[];
  nutrition: { calories: number; protein: number; carbs: number; fats: number; fiber?: number };
  streak: number;
  restDay: boolean;
};

export default function ClientTodayPage() {
  const { me } = useSession();
  const [data, setData] = useState<TodayPayload | null>(null);

  async function load() {
    if (!me?.prefs.active_client_id) return;
    setData(await api<TodayPayload>(`/api/today?clientId=${me.prefs.active_client_id}`));
  }

  useEffect(() => {
    void load();
  }, [me?.prefs.active_client_id]);

  if (!data) return <p>Loading today…</p>;
  const calories = Number(data.nutrition?.calories ?? 0);
  const protein = Number(data.nutrition?.protein ?? 0);
  const calorieGoal = data.day_target?.calorie_target ?? data.client.calorie_target;
  const proteinGoal = data.day_target?.protein_target ?? data.client.protein_target;
  const carbGoal = data.day_target?.carb_target ?? data.client.carb_target;
  const fatGoal = data.day_target?.fat_target ?? data.client.fat_target;
  const fiberGoal = data.day_target?.fiber_target ?? 25;
  const carbs = Number(data.nutrition?.carbs ?? 0);
  const fats = Number(data.nutrition?.fats ?? 0);
  const fiber = Number(data.nutrition?.fiber ?? 0);
  const remaining = Math.round(calorieGoal - calories);
  const caloriePct = Math.min(100, Math.round((calories / calorieGoal) * 100));

  return (
    <div className="space-y-4">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">{formatStudioDate(data.today, "long")}</p>
        <h1 className="display text-4xl">Hello, {data.client.name.split(" ")[0]}</h1>
        <p className="text-muted">{data.client.coach_name ? `Coached by ${data.client.coach_name}` : "No trainer assigned"}</p>
      </div>

      <section className="card overflow-hidden">
        <div className="bg-charcoal px-5 py-4 text-white">
          <p className="text-xs uppercase tracking-[0.16em] text-blush">Today&apos;s session</p>
          <h2 className="display mt-1 text-3xl">{data.workout?.name ?? "Recovery day"}</h2>
          <p className="text-sm text-white/70">
            {data.client.program_name ?? "No program assigned"} · Week {data.client.current_week}
          </p>
        </div>
        <div className="space-y-3 p-5">
          <p>{data.workout?.focus ?? (data.calendarLabel || data.optionalSaturday || "Use today for mobility, steps, and protein.")}</p>
          {data.workout?.phase_name ? <p className="text-sm text-muted">{data.workout.phase_name}</p> : null}
          {data.workout && (
            <Link className="btn btn-blush w-full" href="/client/workout">
              {data.session?.status === "completed" ? "Review workout" : data.session ? "Continue workout" : "Start workout"}
            </Link>
          )}
        </div>
      </section>

      <WeekSchedule clientId={data.client.id} />

      <section className="card p-5">
        <div className="flex items-center justify-between">
          <h2 className="display text-2xl">Daily habits</h2>
          <span className="chip bg-cream">{data.streak}-day streak</span>
        </div>
        <div className="mt-3 space-y-2">
          {data.habits.length === 0 && <p className="text-sm text-muted">No habits are on this Trainerize plan yet.</p>}
          {data.habits.map((habit) => (
            <button
              key={habit.id}
              className={`tap flex w-full items-center justify-between rounded-2xl px-4 py-3 text-left ${habit.completed ? "bg-[#e5f3ea]" : "bg-cream"}`}
              onClick={() =>
                void api("/api/habits/toggle", {
                  method: "POST",
                  body: JSON.stringify({ habit_id: habit.id }),
                }).then(load)
              }
            >
              <span className="font-bold">{habit.name}</span>
              <span>{habit.completed ? "Done" : "Tap to check"}</span>
            </button>
          ))}
        </div>
        <form
          className="mt-3 flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            const form = event.currentTarget;
            const name = String(new FormData(form).get("habit") || "").trim();
            if (!name || !data.client.id) return;
            void api("/api/habits", { method: "POST", body: JSON.stringify({ client_id: data.client.id, name }) }).then(() => {
              form.reset();
              return load();
            });
          }}
        >
          <input className="field" name="habit" placeholder="Habit name" />
          <button className="btn btn-primary" type="submit">+ Add Habit</button>
        </form>
      </section>

      <TodayMacros
        dayType={data.day_target?.day_type ?? "Daily"}
        variance={normalizeVariance(data.client.macro_variance_mode, data.client.macro_variance_value)}
        calories={calories}
        calorieGoal={calorieGoal}
        protein={protein}
        proteinGoal={proteinGoal}
        carbs={carbs}
        carbGoal={carbGoal}
        fats={fats}
        fatGoal={fatGoal}
        fiber={fiber}
        fiberGoal={fiberGoal}
        remaining={remaining}
        caloriePct={caloriePct}
      />

      <Link href="/store" className="card block p-5">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Programs store</p>
        <p className="display mt-1 text-2xl">Browse APF premade programs</p>
      </Link>
    </div>
  );
}

function TodayMacros({
  dayType,
  variance,
  calories,
  calorieGoal,
  protein,
  proteinGoal,
  carbs,
  carbGoal,
  fats,
  fatGoal,
  fiber,
  fiberGoal,
  remaining,
  caloriePct,
}: {
  dayType: string;
  variance: ReturnType<typeof normalizeVariance>;
  calories: number;
  calorieGoal: number;
  protein: number;
  proteinGoal: number;
  carbs: number;
  carbGoal: number;
  fats: number;
  fatGoal: number;
  fiber: number;
  fiberGoal: number;
  remaining: number;
  caloriePct: number;
}) {
  const rows = [
    { label: "Calories", logged: calories, target: calorieGoal, unit: "" },
    { label: "Protein", logged: protein, target: proteinGoal, unit: "g" },
    { label: "Carbs", logged: carbs, target: carbGoal, unit: "g" },
    { label: "Fat", logged: fats, target: fatGoal, unit: "g" },
    { label: "Fiber", logged: fiber, target: fiberGoal, unit: "g" },
  ];
  return (
    <section className="card p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Today&apos;s Macros</p>
          <h2 className="display text-2xl">{dayType}</h2>
        </div>
        <p className="text-sm font-bold">{remaining} kcal left</p>
      </div>
      <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-cream">
        <div className="h-full rounded-full bg-blush" style={{ width: `${caloriePct}%` }} />
      </div>
      <div className="mt-4 space-y-3">
        {rows.map((row) => {
          const status = macroStatus(row.logged, row.target, variance, row.unit);
          const pct = row.target > 0 ? Math.min(100, Math.round((row.logged / row.target) * 100)) : 0;
          return (
            <div key={row.label}>
              <div className="flex justify-between gap-2 text-sm font-bold">
                <span>{row.label}</span>
                <span>{Math.round(row.logged)}{row.unit} / {row.target}{row.unit}</span>
              </div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-cream">
                <div className={`h-full rounded-full ${status.onTarget ? "bg-[#3d8b62]" : "bg-blush"}`} style={{ width: `${pct}%` }} />
              </div>
              <p className="mt-1 text-xs text-muted">{status.detail}</p>
            </div>
          );
        })}
      </div>
      <Link href="/client/nutrition" className="btn btn-ghost mt-4 w-full">Open nutrition diary</Link>
    </section>
  );
}
