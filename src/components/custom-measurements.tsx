"use client";

import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { formatStudioDate } from "@/lib/dates";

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
        <button className="btn btn-ghost" type="button" onClick={() => setOpen((value) => !value)}>
          {open ? "Close" : "+ Add Custom Measurement"}
        </button>
      </div>
      {open && (
        <form className="grid gap-2" onSubmit={(event) => void save(event)}>
          <input className="field" placeholder="Name, such as Bicep" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <input className="field" placeholder="Unit" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} />
          <input className="field" placeholder="Value" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} required />
          <input className="field" type="date" value={form.logged_on} onChange={(e) => setForm({ ...form, logged_on: e.target.value })} />
          <button className="btn btn-primary" type="submit">Save measurement</button>
        </form>
      )}
      {error && <p className="text-sm text-[#9b2c2c]">{error}</p>}
      {saved && <p className="text-sm text-muted">{saved}</p>}
      {names.map((name) => {
        const history = rows.filter((row) => row.name === name);
        const latest = history.at(-1);
        return (
          <div key={name} className="rounded-2xl bg-cream p-3">
            <p className="font-bold">{name} · {latest ? `${latest.value} ${latest.unit}` : "—"}</p>
            <div className="mt-2 space-y-1 text-sm text-muted">
              {[...history].reverse().map((row) => (
                <p key={row.id}>{formatStudioDate(row.logged_on)} · {row.value} {row.unit}</p>
              ))}
            </div>
          </div>
        );
      })}
      {rows.length === 0 && <p className="text-sm text-muted">Add any extra measurement you want to track.</p>}
    </section>
  );
}
