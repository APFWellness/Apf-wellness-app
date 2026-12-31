"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";

type Guidance = {
  enabled?: boolean;
  maxes: { lift: string; one_rm: { label: string } }[];
  suggestions: { exercise_name: string; percent: number; working: { label: string }; warmups: { reps: number; weight: { label: string } }[] }[];
  competition: Record<string, { warmups: { reps: number; weight: { label: string } }[]; attempts: { label: string; weight: { label: string } }[] }> | null;
};

export function LiftGuidance({ clientId, workoutId }: { clientId: string; workoutId?: string }) {
  const [data, setData] = useState<Guidance | null>(null);
  const [lift, setLift] = useState("squat");
  const [oneRm, setOneRm] = useState("");
  const [unit, setUnit] = useState("lb");

  async function load() {
    const params = new URLSearchParams({ clientId });
    if (workoutId) params.set("workoutId", workoutId);
    setData(await api<Guidance>(`/api/lift-maxes?${params.toString()}`));
  }

  useEffect(() => {
    void load().catch(() => setData(null));
  }, [clientId, workoutId]);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    await api("/api/lift-maxes", { method: "POST", body: JSON.stringify({ client_id: clientId, lift, one_rm: oneRm, unit }) });
    setOneRm("");
    await load();
  }

  if (!data?.enabled) return null;
  return (
    <section className="card space-y-3 p-4">
      <h2 className="display text-2xl">Meet lifts</h2>
      <form className="grid gap-2 sm:grid-cols-4" onSubmit={(event) => void save(event)}>
        <select className="field" value={lift} onChange={(e) => setLift(e.target.value)}>
          <option value="squat">Squat</option>
          <option value="bench">Bench</option>
          <option value="deadlift">Deadlift</option>
        </select>
        <input className="field" placeholder="1RM" value={oneRm} onChange={(e) => setOneRm(e.target.value)} />
        <select className="field" value={unit} onChange={(e) => setUnit(e.target.value)}>
          <option value="lb">lb</option>
          <option value="kg">kg</option>
        </select>
        <button className="btn btn-primary" type="submit">Save 1RM</button>
      </form>
      {data.maxes.map((row) => (
        <p key={row.lift} className="text-sm">{row.lift}: {row.one_rm.label}</p>
      ))}
      {data.suggestions.map((row) => (
        <div key={row.exercise_name} className="rounded-2xl bg-cream p-3 text-sm">
          <p className="font-bold">{row.exercise_name} · {row.percent}% · {row.working.label}</p>
          {row.warmups.map((warmup) => (
            <p key={`${row.exercise_name}-${warmup.reps}-${warmup.weight.label}`}>Warmup {warmup.reps} × {warmup.weight.label}</p>
          ))}
        </div>
      ))}
      {data.competition ? (
        <div className="space-y-2">
          <p className="font-bold">Competition day</p>
          {Object.entries(data.competition).map(([name, plan]) => (
            <div key={name} className="rounded-2xl bg-cream p-3 text-sm">
              <p className="font-bold">{name}</p>
              {plan.warmups.map((warmup) => <p key={`${name}-w-${warmup.weight.label}`}>Warmup {warmup.reps} × {warmup.weight.label}</p>)}
              {plan.attempts.map((attempt) => <p key={attempt.label}>{attempt.label}: {attempt.weight.label}</p>)}
            </div>
          ))}
        </div>
      ) : null}
    </section>
  );
}
