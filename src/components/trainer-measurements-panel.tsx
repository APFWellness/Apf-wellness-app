"use client";

import { useEffect, useMemo, useState } from "react";
import { CollapsibleHistory } from "@/components/collapsible-history";
import { api } from "@/lib/api";
import { dateOnly, studioToday } from "@/lib/dates";

const FIELDS = [
  ["weight", "Weight (lb)", "lb"],
  ["body_fat_pct", "Body Fat (%)", "%"],
  ["chest_in", "Chest", "in"],
  ["waist_in", "Waist", "in"],
  ["belly_button_in", "Belly Button", "in"],
  ["under_belly_button_in", "Under Belly Button", "in"],
  ["hips_in", "Hips", "in"],
  ["upper_thigh_in", "Upper Thigh", "in"],
] as const;

const METHODS = ["Calipers", "InBody", "Bioimpedance", "Other"] as const;

type FieldKey = (typeof FIELDS)[number][0];
type PreviousValue = { value: number; logged_on: string; source: "trainer" | "body_stats" };
type Entry = {
  id: string;
  logged_on: string;
  recorded_by_name: string;
  weight: number | null;
  body_fat_pct: number | null;
  body_fat_method: string;
  lean_mass: number | null;
  fat_mass: number | null;
  chest_in: number | null;
  waist_in: number | null;
  belly_button_in: number | null;
  under_belly_button_in: number | null;
  hips_in: number | null;
  upper_thigh_in: number | null;
  notes: string;
};
type Payload = {
  entries: Entry[];
  previous: Partial<Record<FieldKey, PreviousValue>>;
};

const emptyForm = {
  logged_on: "",
  weight: "",
  body_fat_pct: "",
  body_fat_method: "Calipers",
  chest_in: "",
  waist_in: "",
  belly_button_in: "",
  under_belly_button_in: "",
  hips_in: "",
  upper_thigh_in: "",
  notes: "",
};

function shortDate(value: string) {
  const day = dateOnly(value);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return day;
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(
    new Date(`${day}T12:00:00Z`),
  );
}

function formatDelta(current: string, previous: number | undefined, unit: string) {
  if (previous == null || current.trim() === "") return "";
  const next = Number(current);
  if (!Number.isFinite(next)) return "";
  const delta = Math.round((next - previous) * 10) / 10;
  const sign = delta > 0 ? "+" : "";
  return `${sign}${delta}${unit === "%" ? "%" : ` ${unit}`}`;
}

function masses(weight: string, bodyFat: string) {
  const w = Number(weight);
  const bf = Number(bodyFat);
  if (!Number.isFinite(w) || !Number.isFinite(bf) || weight.trim() === "" || bodyFat.trim() === "") {
    return null;
  }
  const fat = Math.round(w * (bf / 100) * 10) / 10;
  return { lean: Math.round((w - fat) * 10) / 10, fat };
}

function priorEntry(entries: Entry[], index: number) {
  return entries[index + 1] ?? null;
}

function changeLabel(current: number | null, previous: number | null | undefined, unit: string) {
  if (current == null || previous == null) return "—";
  const delta = Math.round((current - previous) * 10) / 10;
  const sign = delta > 0 ? "+" : "";
  return `${sign}${delta}${unit === "%" ? "%" : ` ${unit}`}`;
}

export function TrainerMeasurementsPanel({ clientId }: { clientId: string }) {
  const [data, setData] = useState<Payload | null>(null);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Entry | null>(null);

  async function load() {
    setData(await api<Payload>(`/api/trainer-measurements?clientId=${clientId}`));
  }

  useEffect(() => {
    void load().catch((err: Error) => setError(err.message));
  }, [clientId]);

  if (error) return <p className="card p-5">{error}</p>;
  if (!data) return <p>Loading trainer measurements…</p>;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Trainer only</p>
          <h2 className="display text-3xl">Trainer Measurements</h2>
          <p className="text-sm text-muted">In-studio assessments and body fat stay hidden from the client.</p>
        </div>
        <button
          className="btn btn-blush"
          type="button"
          onClick={() => {
            setEditing(null);
            setOpen(true);
          }}
        >
          New Trainer Measurement
        </button>
      </div>

      <CollapsibleHistory title="Trainer Measurements" count={data.entries.length}>
        {data.entries.length === 0 && <p className="card p-5 text-muted">No trainer measurements recorded yet.</p>}
        {data.entries.map((entry, index) => {
          const prior = priorEntry(data.entries, index);
          return (
            <article key={entry.id} className="card space-y-3 p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="display text-2xl">{shortDate(entry.logged_on)}</h3>
                    {index === 0 ? <span className="chip bg-cream">Current</span> : null}
                  </div>
                  <p className="text-sm text-muted">Recorded by {entry.recorded_by_name}</p>
                </div>
                <div className="flex gap-2">
                  <button
                    className="btn btn-ghost"
                    type="button"
                    onClick={() => {
                      setEditing(entry);
                      setOpen(true);
                    }}
                  >
                    Edit
                  </button>
                  <button
                    className="btn btn-ghost"
                    type="button"
                    onClick={() => {
                      if (!window.confirm("Delete this trainer measurement?")) return;
                      void api(`/api/trainer-measurements/${entry.id}`, { method: "DELETE" })
                        .then(() => load())
                        .catch((err: Error) => setError(err.message));
                    }}
                  >
                    Delete
                  </button>
                </div>
              </div>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                <HistoryStat label="Weight" value={entry.weight} unit="lb" change={changeLabel(entry.weight, prior?.weight, "lb")} />
                <HistoryStat
                  label="Body fat"
                  value={entry.body_fat_pct}
                  unit="%"
                  change={changeLabel(entry.body_fat_pct, prior?.body_fat_pct, "%")}
                  note={entry.body_fat_method}
                />
                <HistoryStat label="Lean mass" value={entry.lean_mass} unit="lb" change={changeLabel(entry.lean_mass, prior?.lean_mass, "lb")} />
                <HistoryStat label="Fat mass" value={entry.fat_mass} unit="lb" change={changeLabel(entry.fat_mass, prior?.fat_mass, "lb")} />
                <HistoryStat label="Chest" value={entry.chest_in} unit="in" change={changeLabel(entry.chest_in, prior?.chest_in, "in")} />
                <HistoryStat label="Waist" value={entry.waist_in} unit="in" change={changeLabel(entry.waist_in, prior?.waist_in, "in")} />
                <HistoryStat label="Belly Button" value={entry.belly_button_in} unit="in" change={changeLabel(entry.belly_button_in, prior?.belly_button_in, "in")} />
                <HistoryStat
                  label="Under Belly Button"
                  value={entry.under_belly_button_in}
                  unit="in"
                  change={changeLabel(entry.under_belly_button_in, prior?.under_belly_button_in, "in")}
                />
                <HistoryStat label="Hips" value={entry.hips_in} unit="in" change={changeLabel(entry.hips_in, prior?.hips_in, "in")} />
                <HistoryStat label="Upper Thigh" value={entry.upper_thigh_in} unit="in" change={changeLabel(entry.upper_thigh_in, prior?.upper_thigh_in, "in")} />
              </div>
              {entry.notes ? <p className="rounded-2xl bg-cream p-3 text-sm">{entry.notes}</p> : null}
            </article>
          );
        })}
      </CollapsibleHistory>

      {open && (
        <TrainerMeasurementModal
          clientId={clientId}
          entry={editing}
          onClose={() => {
            setOpen(false);
            setEditing(null);
          }}
          onSaved={() => {
            setOpen(false);
            setEditing(null);
            void load().catch((err: Error) => setError(err.message));
          }}
        />
      )}
    </div>
  );
}

function HistoryStat({
  label,
  value,
  unit,
  change,
  note,
}: {
  label: string;
  value: number | null;
  unit: string;
  change: string;
  note?: string;
}) {
  return (
    <div className="rounded-2xl bg-cream p-3">
      <p className="text-xs font-bold uppercase tracking-[0.12em] text-muted">{label}</p>
      <p className="font-bold">{value == null ? "—" : `${value} ${unit}`}</p>
      <p className="text-xs text-muted">vs prior {change}{note ? ` · ${note}` : ""}</p>
    </div>
  );
}

function TrainerMeasurementModal({
  clientId,
  entry,
  onClose,
  onSaved,
}: {
  clientId: string;
  entry: Entry | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState({
    ...emptyForm,
    logged_on: entry ? dateOnly(entry.logged_on) : studioToday(),
    weight: entry?.weight?.toString() ?? "",
    body_fat_pct: entry?.body_fat_pct?.toString() ?? "",
    body_fat_method: entry?.body_fat_method || "Calipers",
    chest_in: entry?.chest_in?.toString() ?? "",
    waist_in: entry?.waist_in?.toString() ?? "",
    belly_button_in: entry?.belly_button_in?.toString() ?? "",
    under_belly_button_in: entry?.under_belly_button_in?.toString() ?? "",
    hips_in: entry?.hips_in?.toString() ?? "",
    upper_thigh_in: entry?.upper_thigh_in?.toString() ?? "",
    notes: entry?.notes ?? "",
  });
  const [previous, setPrevious] = useState<Partial<Record<FieldKey, PreviousValue>>>({});
  const [error, setError] = useState("");
  const computed = useMemo(() => masses(form.weight, form.body_fat_pct), [form.weight, form.body_fat_pct]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    const exclude = entry?.id ? `&excludeId=${entry.id}` : "";
    void api<Payload>(`/api/trainer-measurements?clientId=${clientId}${exclude}`)
      .then((payload) => setPrevious(payload.previous))
      .catch((err: Error) => setError(err.message));
  }, [clientId, entry?.id]);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    try {
      const body = { client_id: clientId, ...form };
      if (entry) {
        await api(`/api/trainer-measurements/${entry.id}`, { method: "PATCH", body: JSON.stringify(body) });
      } else {
        await api("/api/trainer-measurements", { method: "POST", body: JSON.stringify(body) });
      }
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save that trainer measurement");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center" onClick={onClose}>
      <form
        className="card max-h-[90dvh] w-full max-w-2xl space-y-3 overflow-y-auto p-4"
        onClick={(event) => event.stopPropagation()}
        onSubmit={(event) => void save(event)}
        role="dialog"
        aria-labelledby="trainer-measurement-title"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 id="trainer-measurement-title" className="display text-2xl">
            {entry ? "Edit Trainer Measurement" : "New Trainer Measurement"}
          </h2>
          <button className="btn btn-ghost" type="button" onClick={onClose}>Close</button>
        </div>
        <label className="grid gap-1 text-sm font-bold">
          Date
          <input
            className="field"
            type="date"
            value={form.logged_on}
            onChange={(event) => setForm({ ...form, logged_on: event.target.value })}
          />
        </label>
        {FIELDS.map(([key, label, unit]) => {
          const prev = previous[key];
          const delta = formatDelta(form[key], prev?.value, unit);
          return (
            <label key={key} className="grid gap-1 text-sm font-bold">
              {label}
              <div className="grid gap-2 sm:grid-cols-[1fr_auto] sm:items-center">
                <input
                  className="field"
                  inputMode="decimal"
                  aria-label={label}
                  value={form[key]}
                  onChange={(event) => setForm({ ...form, [key]: event.target.value })}
                />
                <div className="text-xs font-bold text-muted sm:min-w-44 sm:text-right">
                  {prev ? (
                    <p>
                      Prev ({shortDate(prev.logged_on)}): {prev.value} {unit}
                      {prev.source === "body_stats" ? " · Body Stats" : ""}
                    </p>
                  ) : (
                    <p>Prev: —</p>
                  )}
                  {delta ? <p className="text-ink">Δ {delta}</p> : null}
                </div>
              </div>
            </label>
          );
        })}
        <label className="grid gap-1 text-sm font-bold">
          Body fat method
          <select
            className="field"
            value={form.body_fat_method}
            onChange={(event) => setForm({ ...form, body_fat_method: event.target.value })}
          >
            {METHODS.map((method) => (
              <option key={method} value={method}>{method}</option>
            ))}
          </select>
        </label>
        {computed ? (
          <p className="rounded-2xl bg-cream p-3 text-sm font-bold">
            Lean mass {computed.lean} lb · Fat mass {computed.fat} lb
          </p>
        ) : (
          <p className="text-sm text-muted">Enter weight and body fat % to calculate lean mass and fat mass.</p>
        )}
        <label className="grid gap-1 text-sm font-bold">
          Trainer notes
          <textarea
            className="field min-h-20"
            value={form.notes}
            onChange={(event) => setForm({ ...form, notes: event.target.value })}
            placeholder="Caliper sites or assessment notes"
          />
        </label>
        {error ? <p className="text-sm font-bold text-[#9b2c2c]">{error}</p> : null}
        <div className="flex gap-2">
          <button className="btn btn-primary flex-1" type="submit">Save</button>
          <button className="btn btn-ghost flex-1" type="button" onClick={onClose}>Cancel</button>
        </div>
      </form>
    </div>
  );
}
