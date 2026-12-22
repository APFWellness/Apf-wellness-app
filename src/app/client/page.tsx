"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useSession } from "@/components/session";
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
  };
  day_target?: {
    day_type: string;
    calorie_target: number;
    protein_target: number;
    carb_target: number;
    fat_target: number;
  };
  workout: { id: string; name: string; focus: string; week_number: number; day_number: number; phase_name?: string | null } | null;
  optionalSaturday?: string;
  calendarLabel?: string;
  session: { id: string; status: string } | null;
  habits: { id: string; name: string; completed: boolean }[];
  nutrition: { calories: number; protein: number; carbs: number; fats: number };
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
  const carbs = Number(data.nutrition?.carbs ?? 0);
  const fats = Number(data.nutrition?.fats ?? 0);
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

      <section className="card p-5">
        <div className="flex items-center justify-between">
          <h2 className="display text-2xl">Fuel</h2>
          <Link href="/client/nutrition" className="tap inline-flex items-center text-sm font-bold">Open diary</Link>
        </div>
        <p className="mt-1 text-xs font-bold uppercase tracking-[0.12em] text-muted">
          {data.day_target?.day_type ?? "Daily"} Target
        </p>
        <p className="mt-2 text-sm text-muted">
          {remaining} kcal remaining · {Math.round(protein)} / {proteinGoal}g protein · {Math.round(carbs)} / {carbGoal}g carbs · {Math.round(fats)} / {fatGoal}g fat
        </p>
        <div className="mt-3 h-3 overflow-hidden rounded-full bg-cream">
          <div className="h-full rounded-full bg-blush" style={{ width: `${caloriePct}%` }} />
        </div>
      </section>

      <Link href="/store" className="card block p-5">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Programs store</p>
        <p className="display mt-1 text-2xl">Browse APF premade programs</p>
      </Link>
    </div>
  );
}
