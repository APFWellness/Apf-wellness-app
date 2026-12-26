"use client";

import { useEffect, useMemo, useState } from "react";
import { CollapsibleHistory } from "@/components/collapsible-history";
import { api } from "@/lib/api";
import { dateOnly, formatStudioDate, studioToday } from "@/lib/dates";

type CustomRow = {
  id: string;
  name: string;
  unit: string;
  value: number;
  logged_on: string;
};

export function CustomMeasurements() {
  const [rows, setRows] = useState<CustomRow[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", unit: "in", value: "", logged_on: "" });
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");

  async function load() {
    setRows(await api<CustomRow[]>("/api/custom-measurements"));
  }

  useEffect(() => {
    void load().catch((err: Error) => setError(err.message));
  }, []);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setSaved("");
    try {
      await api("/api/custom-measurements", { method: "POST", body: JSON.stringify(form) });
      setForm({ name: form.name, unit: form.unit, value: "", logged_on: "" });
      setSaved("Measurement saved.");
      setOpen(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save that measurement");
    }
  }

  const names = useMemo(() => [...new Set(rows.map((row) => row.name))], [rows]);

  return (
    <section className="card space-y-3 p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="display text-2xl">My measurements</h2>
        <button className="btn btn-ghost" type="button" onClick={() => setOpen(true)}>
          + Add Custom Measurement
        </button>
      </div>
      {open && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/40 p-4 sm:items-center" onClick={() => setOpen(false)}>
          <form
            className="card w-full max-w-lg space-y-3 p-4"
            onClick={(event) => event.stopPropagation()}
            onSubmit={(event) => void save(event)}
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="display text-2xl">Add Custom Measurement</h2>
              <button className="btn btn-ghost" type="button" onClick={() => setOpen(false)}>Close</button>
            </div>
            <input className="field" placeholder="Name, such as Bicep" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            <input className="field" placeholder="Unit" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} />
            <input className="field" placeholder="Value" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} required />
            <CustomPrevious rows={rows} name={form.name} before={form.logged_on || ""} typed={form.value} />
            <input className="field" type="date" value={form.logged_on} onChange={(e) => setForm({ ...form, logged_on: e.target.value })} />
            <div className="flex gap-2">
              <button className="btn btn-primary flex-1" type="submit">Save</button>
              <button className="btn btn-ghost flex-1" type="button" onClick={() => setOpen(false)}>Cancel</button>
            </div>
          </form>
        </div>
      )}
      {error && <p className="text-sm text-[#9b2c2c]">{error}</p>}
      {saved && <p className="text-sm text-muted">{saved}</p>}
      {names.map((name) => {
        const history = rows.filter((row) => row.name === name);
        const latest = history.at(-1);
        return (
          <div key={name} className="rounded-2xl bg-cream p-3">
            <p className="font-bold">{name} · {latest ? `${latest.value} ${latest.unit}` : "—"}</p>
            <div className="mt-2">
              <CollapsibleHistory title={name} count={history.length}>
                {[...history].reverse().map((row, index) => (
                  <p key={row.id} className="text-sm text-muted">
                    {index === 0 ? "Current · " : ""}
                    {formatStudioDate(row.logged_on)} · {row.value} {row.unit}
                  </p>
                ))}
              </CollapsibleHistory>
            </div>
          </div>
        );
      })}
      {rows.length === 0 && <p className="text-sm text-muted">Add any extra measurement you want to track.</p>}
    </section>
  );
}

function CustomPrevious({
  rows,
  name,
  before,
  typed,
}: {
  rows: CustomRow[];
  name: string;
  before: string;
  typed: string;
}) {
  const cutoff = before || studioToday();
  const previous = rows
    .filter((row) => row.name.trim().toLowerCase() === name.trim().toLowerCase() && dateOnly(row.logged_on) < cutoff)
    .sort((a, b) => dateOnly(a.logged_on).localeCompare(dateOnly(b.logged_on)))
    .at(-1);
  if (!name.trim()) return null;
  if (!previous) return <p className="text-xs text-muted">No previous</p>;
  const next = Number(typed);
  const delta = typed.trim() && Number.isFinite(next) ? Math.round((next - previous.value) * 10) / 10 : null;
  const date = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(
    new Date(`${dateOnly(previous.logged_on)}T12:00:00Z`),
  );
  return (
    <p className="text-xs text-muted">
      Last: {previous.value} {previous.unit} · {date}
      {delta && delta !== 0 ? ` · ${delta > 0 ? "+" : ""}${delta} ${previous.unit}` : ""}
    </p>
  );
}
