"use client";

import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { formatStudioDate } from "@/lib/dates";

const MEASURES = [
  ["chest_in", "Chest"],
  ["waist_in", "Waist"],
  ["belly_button_in", "Belly Button"],
  ["under_belly_button_in", "Under Belly Button"],
  ["hips_in", "Hips"],
  ["upper_thigh_in", "Upper Thigh"],
] as const;

type MeasureKey = (typeof MEASURES)[number][0];

export type Stat = {
  id?: string;
  logged_on: string;
  weight: number | null;
  body_fat_pct: number | null;
  chest_in?: number | null;
  waist_in?: number | null;
  belly_button_in?: number | null;
  under_belly_button_in?: number | null;
  hips_in?: number | null;
  upper_thigh_in?: number | null;
};

const emptyForm = {
  logged_on: "",
  weight: "",
  body_fat_pct: "",
  chest_in: "",
  waist_in: "",
  belly_button_in: "",
  under_belly_button_in: "",
  hips_in: "",
  upper_thigh_in: "",
};

export function BodyStatsPanel({ clientId }: { clientId: string }) {
  const [stats, setStats] = useState<Stat[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");

  async function load() {
    setStats(await api<Stat[]>(`/api/stats?clientId=${clientId}`));
  }

  useEffect(() => {
    void load().catch((err: Error) => setError(err.message));
  }, [clientId]);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    try {
      await api("/api/stats", { method: "POST", body: JSON.stringify({ client_id: clientId, ...form }) });
      setForm(emptyForm);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save stats");
    }
  }

  const ordered = [...stats].sort((a, b) => a.logged_on.localeCompare(b.logged_on));

  return (
    <div className="space-y-4">
      <Trend title="Weight" unit="lb" points={pointsFor(ordered, "weight")} />
      <Trend title="Body fat" unit="%" points={pointsFor(ordered, "body_fat_pct")} />
      {MEASURES.map(([key, label]) => (
        <Trend key={key} title={label} unit="in" points={pointsFor(ordered, key)} />
      ))}
      <section className="card p-4">
        <h2 className="display text-2xl">Check-in history</h2>
        <div className="mt-3 space-y-2">
          {[...ordered].reverse().map((row) => (
            <div key={row.id ?? row.logged_on} className="rounded-2xl bg-cream px-3 py-2 text-sm">
              <p className="font-bold">{formatStudioDate(row.logged_on)}</p>
              <p>Weight {show(row.weight, "lb")} · Body fat {show(row.body_fat_pct, "%")}</p>
              <p className="text-muted">
                {MEASURES.map(([key, label]) => `${label} ${show(row[key] ?? null, "in")}`).join(" · ")}
              </p>
            </div>
          ))}
          {ordered.length === 0 && <p className="text-sm text-muted">No body stats logged yet.</p>}
        </div>
      </section>
      <form className="card grid gap-2 p-4" onSubmit={(event) => void save(event)}>
        <h2 className="display text-2xl">Log check-in</h2>
        <p className="text-sm text-muted">Fill in any of the fields for this date.</p>
        <input className="field" type="date" value={form.logged_on} onChange={(e) => setForm({ ...form, logged_on: e.target.value })} />
        <input className="field" placeholder="Body weight (lb)" value={form.weight} onChange={(e) => setForm({ ...form, weight: e.target.value })} />
        <input className="field" placeholder="Body fat %" value={form.body_fat_pct} onChange={(e) => setForm({ ...form, body_fat_pct: e.target.value })} />
        {MEASURES.map(([key, label]) => (
          <input
            key={key}
            className="field"
            placeholder={`${label} (in)`}
            value={form[key]}
            onChange={(e) => setForm({ ...form, [key]: e.target.value })}
          />
        ))}
        {error && <p className="text-sm text-[#9b2c2c]">{error}</p>}
        <button className="btn btn-primary" type="submit">Save check-in</button>
      </form>
    </div>
  );
}

function pointsFor(stats: Stat[], key: "weight" | "body_fat_pct" | MeasureKey) {
  return stats
    .filter((row) => row[key] !== null && row[key] !== undefined)
    .map((row) => ({ x: row.logged_on, y: Number(row[key]) }));
}

function show(value: number | null | undefined, unit: string) {
  return value === null || value === undefined ? "—" : `${value} ${unit}`;
}

function Trend({ title, unit, points }: { title: string; unit: string; points: { x: string; y: number }[] }) {
  const plotted = useMemo(() => {
    if (points.length === 0) return [];
    const ys = points.map((p) => p.y);
    const min = Math.min(...ys);
    const max = Math.max(...ys);
    const span = max - min || 1;
    return points.map((point, i) => ({
      x: points.length === 1 ? 150 : (i / (points.length - 1)) * 280 + 10,
      y: 90 - ((point.y - min) / span) * 70,
    }));
  }, [points]);
  const path = plotted.map((point, i) => `${i === 0 ? "M" : "L"}${point.x},${point.y}`).join(" ");
  const latest = points.at(-1);
  return (
    <section className="card p-4">
      <div className="flex items-end justify-between">
        <h2 className="display text-2xl">{title}</h2>
        <p className="font-bold">{latest ? `${latest.y} ${unit}` : "—"}</p>
      </div>
      {points.length > 0 ? (
        <svg viewBox="0 0 300 100" className="mt-2 h-28 w-full">
          {points.length > 1 && <path d={path} fill="none" stroke="#111111" strokeWidth="3" />}
          {plotted.map((point, i) => (
            <circle key={`${point.x}-${point.y}-${i}`} cx={point.x} cy={point.y} r="5" fill="#111111" />
          ))}
        </svg>
      ) : (
        <p className="mt-2 text-sm text-muted">No check-in logged yet.</p>
      )}
    </section>
  );
}
