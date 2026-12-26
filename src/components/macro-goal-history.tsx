"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";

type HistoryRow = {
  id: string;
  changed_by_name: string;
  changed_at: string;
  day_scope: string;
  prev_calories: number | null;
  prev_protein: number | null;
  prev_carbs: number | null;
  prev_fat: number | null;
  prev_fiber: number | null;
  prev_sodium: number | null;
  new_calories: number | null;
  new_protein: number | null;
  new_carbs: number | null;
  new_fat: number | null;
  new_fiber: number | null;
  new_sodium: number | null;
  note: string;
};

function delta(prev: number | null, next: number | null, unit: string) {
  if (prev == null || next == null) return "—";
  const change = Math.round((Number(next) - Number(prev)) * 10) / 10;
  const sign = change > 0 ? "+" : "";
  return `${prev}${unit} → ${next}${unit} (${sign}${change}${unit})`;
}

export function MacroGoalHistory({ clientId, refreshKey = 0 }: { clientId: string; refreshKey?: number }) {
  const [rows, setRows] = useState<HistoryRow[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    void api<HistoryRow[]>(`/api/macro-goal-history?clientId=${clientId}`)
      .then(setRows)
      .catch((err: Error) => setError(err.message));
  }, [clientId, refreshKey]);

  return (
    <section className="card space-y-3 p-4">
      <h2 className="display text-2xl">Macro Goal History</h2>
      {error ? <p className="text-sm text-[#9b2c2c]">{error}</p> : null}
      {rows.length === 0 && <p className="text-sm text-muted">No macro goal changes recorded yet.</p>}
      <div className="space-y-3">
        {rows.map((row) => (
          <article key={row.id} className="rounded-2xl bg-cream p-3">
            <p className="font-bold">{new Date(row.changed_at).toLocaleString()}</p>
            <p className="text-sm text-muted">
              {row.changed_by_name} · {row.day_scope}
            </p>
            <div className="mt-2 grid gap-1 text-sm">
              <p>Calories: {delta(row.prev_calories, row.new_calories, "")}</p>
              <p>Protein: {delta(row.prev_protein, row.new_protein, "g")}</p>
              <p>Carbs: {delta(row.prev_carbs, row.new_carbs, "g")}</p>
              <p>Fat: {delta(row.prev_fat, row.new_fat, "g")}</p>
              <p>Fiber: {delta(row.prev_fiber, row.new_fiber, "g")}</p>
              <p>Sodium: {delta(row.prev_sodium, row.new_sodium, " mg")}</p>
            </div>
            {row.note ? <p className="mt-2 text-sm">{row.note}</p> : <p className="mt-2 text-sm text-muted">No change note.</p>}
          </article>
        ))}
      </div>
    </section>
  );
}
