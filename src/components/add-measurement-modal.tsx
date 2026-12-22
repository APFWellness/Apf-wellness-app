"use client";

import { useEffect, useState } from "react";
import { useSession } from "@/components/session";
import { api } from "@/lib/api";
import { studioToday } from "@/lib/dates";

const MEASURES = [
  ["weight", "Body weight (lb)"],
  ["body_fat_pct", "Body fat %"],
  ["chest_in", "Chest (in)"],
  ["waist_in", "Waist (in)"],
  ["belly_button_in", "Belly Button (in)"],
  ["under_belly_button_in", "Under Belly Button (in)"],
  ["hips_in", "Hips (in)"],
  ["upper_thigh_in", "Upper Thigh (in)"],
] as const;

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

type ExtraRow = { name: string; unit: string };

export function AddMeasurementModal({
  clientId,
  date,
  onClose,
  onSaved,
}: {
  clientId: string;
  date?: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { me } = useSession();
  const clientView = me?.viewer.kind === "client";
  const [form, setForm] = useState({ ...emptyForm, logged_on: date || studioToday() });
  const [extras, setExtras] = useState<ExtraRow[]>([]);
  const [extraValues, setExtraValues] = useState<Record<string, string>>({});
  const [newExtra, setNewExtra] = useState({ name: "", unit: "in", value: "" });
  const [error, setError] = useState("");

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    if (!clientView) return;
    void api<ExtraRow[]>("/api/custom-measurements")
      .then((rows) => {
        const names = new Map<string, string>();
        for (const row of rows) names.set(row.name, row.unit);
        setExtras([...names.entries()].map(([name, unit]) => ({ name, unit })));
      })
      .catch(() => setExtras([]));
  }, [clientView]);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    try {
      await api("/api/stats", { method: "POST", body: JSON.stringify({ client_id: clientId, ...form }) });
      if (clientView) {
        const loggedOn = form.logged_on || studioToday();
        for (const extra of extras) {
          const value = extraValues[extra.name]?.trim();
          if (!value) continue;
          await api("/api/custom-measurements", {
            method: "POST",
            body: JSON.stringify({ name: extra.name, unit: extra.unit, value, logged_on: loggedOn }),
          });
        }
        if (newExtra.name.trim() && newExtra.value.trim()) {
          await api("/api/custom-measurements", {
            method: "POST",
            body: JSON.stringify({ ...newExtra, logged_on: loggedOn }),
          });
        }
      }
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save stats");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center" onClick={onClose}>
      <form
        className="card max-h-[90dvh] w-full max-w-lg space-y-3 overflow-y-auto p-4"
        onClick={(event) => event.stopPropagation()}
        onSubmit={(event) => void save(event)}
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="display text-2xl">Add Measurement</h2>
          <button className="btn btn-ghost" type="button" onClick={onClose}>Close</button>
        </div>
        <p className="text-sm text-muted">Fill in any of the fields for this date.</p>
        <label className="grid gap-1 text-sm font-bold">
          Date
          <input className="field" type="date" value={form.logged_on} onChange={(e) => setForm({ ...form, logged_on: e.target.value })} />
        </label>
        {MEASURES.map(([key, label]) => (
          <input
            key={key}
            className="field"
            placeholder={label}
            value={form[key]}
            onChange={(e) => setForm({ ...form, [key]: e.target.value })}
          />
        ))}
        {clientView && (
          <div className="space-y-2 rounded-2xl bg-cream p-3">
            <p className="text-sm font-bold">Extra measurements</p>
            {extras.map((extra) => (
              <input
                key={extra.name}
                className="field"
                placeholder={`${extra.name} (${extra.unit})`}
                value={extraValues[extra.name] ?? ""}
                onChange={(e) => setExtraValues({ ...extraValues, [extra.name]: e.target.value })}
              />
            ))}
            <input className="field" placeholder="New extra measurement name" value={newExtra.name} onChange={(e) => setNewExtra({ ...newExtra, name: e.target.value })} />
            <input className="field" placeholder="Unit" value={newExtra.unit} onChange={(e) => setNewExtra({ ...newExtra, unit: e.target.value })} />
            <input className="field" placeholder="Value" value={newExtra.value} onChange={(e) => setNewExtra({ ...newExtra, value: e.target.value })} />
          </div>
        )}
        {error && <p className="text-sm text-[#9b2c2c]">{error}</p>}
        <div className="flex gap-2">
          <button className="btn btn-primary flex-1" type="submit">Save</button>
          <button className="btn btn-ghost flex-1" type="button" onClick={onClose}>Cancel</button>
        </div>
      </form>
    </div>
  );
}
