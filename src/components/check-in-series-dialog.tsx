"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import { studioToday, studioWeekday } from "@/lib/dates";
import type { CheckInSeries } from "@/lib/check-ins";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const DEFAULT_INSTRUCTIONS =
  "It's time for your accountability check-in! Please input your measurements and weight, and fill out your check-in form.";

export function CheckInSeriesDialog({
  clientId,
  series,
  defaultDate,
  onClose,
  onSaved,
}: {
  clientId: string;
  series?: CheckInSeries | null;
  defaultDate?: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const initialDate = series?.starts_on || defaultDate || studioToday();
  const [title, setTitle] = useState(series?.title || "Accountability Check-In");
  const [instructions, setInstructions] = useState(series?.instructions || DEFAULT_INSTRUCTIONS);
  const [start, setStart] = useState(initialDate);
  const [mode, setMode] = useState(series?.repeat_mode || "once");
  const [weekdays, setWeekdays] = useState<number[]>(
    series?.weekdays?.length ? series.weekdays : [studioWeekday(initialDate)],
  );
  const [intervalDays, setIntervalDays] = useState(String(Math.max(2, Number(series?.interval_days) || 7)));
  const [end, setEnd] = useState(series?.ends_on || "");
  const [count, setCount] = useState(series?.occurrence_count ? String(series.occurrence_count) : "");
  const [error, setError] = useState("");

  function chooseDate(next: string) {
    setStart(next);
    if (mode === "weekly" || mode === "biweekly") setWeekdays([studioWeekday(next)]);
  }

  function chooseMode(next: string) {
    setMode(next);
    if (next === "weekly" || next === "biweekly") setWeekdays([studioWeekday(start)]);
  }

  async function save() {
    setError("");
    try {
      const body = {
        client_id: clientId,
        title,
        instructions,
        starts_on: start,
        ends_on: end,
        occurrence_count: count,
        repeat_mode: mode,
        weekdays: mode === "weekly" || mode === "biweekly" ? weekdays : [],
        interval_days: Math.max(2, Number(intervalDays) || 7),
      };
      if (series?.id) await api(`/api/check-ins/${series.id}`, { method: "PATCH", body: JSON.stringify(body) });
      else await api("/api/check-ins", { method: "POST", body: JSON.stringify(body) });
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save that check-in");
    }
  }

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/40 p-4 sm:items-center">
      <div className="card max-h-[90dvh] w-full max-w-md space-y-3 overflow-y-auto p-4">
        <h2 className="display text-2xl">{series ? "Edit Check-In" : "Add Check-In"}</h2>
        <input className="field" value={title} onChange={(e) => setTitle(e.target.value)} />
        <textarea className="field min-h-24" value={instructions} onChange={(e) => setInstructions(e.target.value)} />
        <label className="grid gap-1 text-sm font-bold">
          Check-in date
          <input className="field" type="date" value={start} onChange={(e) => chooseDate(e.target.value)} />
        </label>
        <div className="grid gap-2">
          {[
            ["once", "One-time"],
            ["weekly", "Weekly on this day"],
            ["biweekly", "Every 2 weeks"],
            ["monthly", "Monthly"],
            ["interval", "Every N days"],
          ].map(([value, label]) => (
            <button key={value} className={`btn ${mode === value ? "btn-primary" : "btn-ghost"}`} type="button" onClick={() => chooseMode(value)}>
              {label}
            </button>
          ))}
        </div>
        {(mode === "weekly" || mode === "biweekly") && (
          <div className="flex flex-wrap gap-2">
            {WEEKDAYS.map((label, index) => {
              const day = index + 1;
              const on = weekdays.includes(day);
              return (
                <button
                  key={label}
                  className={`btn ${on ? "btn-primary" : "btn-ghost"}`}
                  type="button"
                  onClick={() => setWeekdays((current) => (on ? current.filter((item) => item !== day) : [...current, day]))}
                >
                  {label}
                </button>
              );
            })}
          </div>
        )}
        {mode === "interval" && (
          <label className="grid gap-1 text-sm font-bold">
            Every N days
            <input className="field" type="number" min={2} value={intervalDays} onChange={(e) => setIntervalDays(e.target.value)} />
          </label>
        )}
        <label className="grid gap-1 text-sm font-bold">
          End date (optional)
          <input className="field" type="date" value={end} onChange={(e) => setEnd(e.target.value)} />
        </label>
        <label className="grid gap-1 text-sm font-bold">
          Occurrence count (optional)
          <input className="field" type="number" min={1} value={count} onChange={(e) => setCount(e.target.value)} />
        </label>
        {error && <p className="text-sm text-[#9b2c2c]">{error}</p>}
        <button className="btn btn-primary w-full" type="button" onClick={() => void save()}>Save check-in</button>
        <button className="btn btn-ghost w-full" type="button" onClick={onClose}>Cancel</button>
      </div>
    </div>
  );
}
