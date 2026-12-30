"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";

type Goal = {
  id: string;
  kind: string;
  title: string;
  exercise_name: string;
  target_value: number | null;
  target_reps: number | null;
  unit: string;
  ends_on: string;
  progress: { current_label: string; percent: number };
};

const KINDS = [
  ["strength", "Strength"],
  ["body_weight", "Body weight"],
  ["body_fat", "Body fat %"],
  ["measurement", "Measurement"],
  ["custom", "Custom"],
] as const;

export function ClientGoals({ clientId }: { clientId: string }) {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [form, setForm] = useState({ kind: "strength", title: "", exercise_name: "", target_value: "", target_reps: "", unit: "lb", ends_on: "" });
  const [error, setError] = useState("");

  async function load() {
    setGoals(await api<Goal[]>(`/api/goals?clientId=${clientId}`));
  }

  useEffect(() => {
    void load().catch((err: Error) => setError(err.message));
  }, [clientId]);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    try {
      await api("/api/goals", { method: "POST", body: JSON.stringify({ ...form, client_id: clientId }) });
      setForm({ kind: "strength", title: "", exercise_name: "", target_value: "", target_reps: "", unit: "lb", ends_on: "" });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save that goal");
    }
  }

  return (
    <section className="card space-y-3 p-4">
      <h2 className="display text-2xl">Goals</h2>
      {error ? <p className="text-sm text-[#9b2c2c]">{error}</p> : null}
      {goals.length === 0 ? <p className="text-sm text-muted">No goals yet.</p> : null}
      {goals.map((goal) => (
        <article key={goal.id} className="rounded-2xl bg-cream p-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-bold">{goal.title}</p>
              <p className="text-sm text-muted">
                {goal.kind.replace("_", " ")}
                {goal.target_value != null ? ` · target ${goal.target_value}${goal.unit ? ` ${goal.unit}` : ""}` : ""}
                {goal.target_reps ? ` · ${goal.target_reps} reps` : ""}
                {` · by ${goal.ends_on}`}
              </p>
              <p className="text-sm">{goal.progress.current_label} · {goal.progress.percent}% of target</p>
            </div>
            <button className="btn btn-ghost" type="button" onClick={() => void api(`/api/goals/${goal.id}`, { method: "DELETE" }).then(load)}>
              Delete
            </button>
          </div>
        </article>
      ))}
      <form className="grid gap-2" onSubmit={(event) => void save(event)}>
        <select className="field" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>
          {KINDS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <input className="field" placeholder="Goal" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
        {form.kind === "strength" ? (
          <input className="field" placeholder="Exercise" value={form.exercise_name} onChange={(e) => setForm({ ...form, exercise_name: e.target.value })} />
        ) : null}
        <div className="grid grid-cols-2 gap-2">
          <input className="field" placeholder="Target" value={form.target_value} onChange={(e) => setForm({ ...form, target_value: e.target.value })} />
          <input className="field" type="date" value={form.ends_on} onChange={(e) => setForm({ ...form, ends_on: e.target.value })} required />
        </div>
        {form.kind === "strength" ? (
          <input className="field" placeholder="Target reps" value={form.target_reps} onChange={(e) => setForm({ ...form, target_reps: e.target.value })} />
        ) : null}
        <button className="btn btn-blush" type="submit">Save goal</button>
      </form>
    </section>
  );
}
