"use client";

import { useEffect, useMemo, useState } from "react";
import { useSession } from "@/components/session";
import { api } from "@/lib/api";
import { addDays, dateOnly, formatStudioDate, studioToday } from "@/lib/dates";

const MEASURES = [
  ["weight", "Weight", "lb"],
  ["body_fat_pct", "BF%", "%"],
  ["chest_in", "Chest", "in"],
  ["waist_in", "Waist", "in"],
  ["belly_button_in", "Belly Button", "in"],
  ["under_belly_button_in", "Under Belly Button", "in"],
  ["hips_in", "Hips", "in"],
  ["upper_thigh_in", "Upper Thigh", "in"],
] as const;

const RANGES = [
  ["1M", 31],
  ["3M", 92],
  ["6M", 183],
  ["1Y", 365],
  ["3Y", 1095],
  ["All", 0],
] as const;

type RangeKey = (typeof RANGES)[number][0];
type Point = { date: string; value: number };
type ExtraRow = { id: string; name: string; unit: string; value: number; logged_on: string };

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
  const { me } = useSession();
  const clientView = me?.viewer.kind === "client";
  const [stats, setStats] = useState<Stat[]>([]);
  const [extras, setExtras] = useState<ExtraRow[]>([]);
  const [metric, setMetric] = useState("weight");
  const [range, setRange] = useState<RangeKey>("1Y");
  const [rangeReady, setRangeReady] = useState(false);
  const [active, setActive] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [extraValues, setExtraValues] = useState<Record<string, string>>({});
  const [newExtra, setNewExtra] = useState({ name: "", unit: "in", value: "" });
  const [error, setError] = useState("");

  useEffect(() => {
    if (!adding) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") closeModal();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [adding]);

  function openModal() {
    setError("");
    setForm({ ...emptyForm, logged_on: studioToday() });
    setExtraValues({});
    setNewExtra({ name: "", unit: "in", value: "" });
    setAdding(true);
  }

  function closeModal() {
    setAdding(false);
    setForm(emptyForm);
    setExtraValues({});
    setNewExtra({ name: "", unit: "in", value: "" });
  }

  async function load() {
    setStats(await api<Stat[]>(`/api/stats?clientId=${clientId}`));
    if (clientView) setExtras(await api<ExtraRow[]>("/api/custom-measurements"));
  }

  useEffect(() => {
    setRangeReady(false);
    void load().catch((err: Error) => setError(err.message));
  }, [clientId, clientView]);

  const options = useMemo(() => {
    const studio = MEASURES.map(([key, label, unit]) => ({ key, label, unit }));
    if (!clientView) return studio;
    const names = [...new Set(extras.map((row) => row.name))];
    return [
      ...studio,
      ...names.map((name) => ({
        key: `extra:${name}`,
        label: name,
        unit: extras.find((row) => row.name === name)?.unit || "",
      })),
    ];
  }, [clientView, extras]);

  const selected = options.find((option) => option.key === metric) ?? options[0];
  const allPoints = useMemo(() => pointsFor(stats, extras, selected.key), [stats, extras, selected.key]);

  useEffect(() => {
    if (rangeReady || allPoints.length === 0) return;
    const yearPoints = filterRange(allPoints, "1Y");
    setRange(yearPoints.length >= 2 ? "1Y" : "All");
    setRangeReady(true);
  }, [allPoints, rangeReady]);

  const visible = useMemo(() => filterRange(allPoints, range), [allPoints, range]);
  const latest = visible.at(-1) ?? null;
  const starting = visible[0] ?? null;
  const change = latest && starting ? latest.value - starting.value : null;

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    try {
      await api("/api/stats", { method: "POST", body: JSON.stringify({ client_id: clientId, ...form }) });
      if (clientView) {
        const loggedOn = form.logged_on || studioToday();
        for (const [name, value] of Object.entries(extraValues)) {
          if (!value.trim()) continue;
          const unit = extras.find((row) => row.name === name)?.unit || "in";
          await api("/api/custom-measurements", {
            method: "POST",
            body: JSON.stringify({ name, unit, value, logged_on: loggedOn }),
          });
        }
        if (newExtra.name.trim() && newExtra.value.trim()) {
          await api("/api/custom-measurements", {
            method: "POST",
            body: JSON.stringify({
              name: newExtra.name,
              unit: newExtra.unit,
              value: newExtra.value,
              logged_on: loggedOn,
            }),
          });
        }
      }
      closeModal();
      setRangeReady(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save stats");
    }
  }

  return (
    <div className="space-y-4">
      <section className="card space-y-4 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="display text-2xl">Measurements</h2>
          <button className="btn btn-primary" type="button" onClick={openModal}>
            Add Measurement
          </button>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {options.map((option) => (
            <button
              key={option.key}
              className={`btn shrink-0 ${selected.key === option.key ? "btn-primary" : "btn-ghost"}`}
              type="button"
              onClick={() => {
                setMetric(option.key);
                setActive(null);
              }}
            >
              {option.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {RANGES.map(([key]) => (
            <button
              key={key}
              className={`btn ${range === key ? "btn-primary" : "btn-ghost"}`}
              type="button"
              onClick={() => {
                setRange(key);
                setActive(null);
              }}
            >
              {key}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-2 text-center">
          <Summary label="Latest" value={formatValue(latest?.value, selected.unit)} />
          <Summary label="Starting" value={formatValue(starting?.value, selected.unit)} />
          <Summary label="Change" value={formatChange(change, selected.unit)} />
        </div>
        <MeasurementChart points={visible} unit={selected.unit} active={active} onActive={setActive} />
        <div className="space-y-2">
          <h3 className="font-bold">History</h3>
          {[...visible].reverse().map((point, index, rows) => {
            const previous = rows[index + 1];
            const delta = previous ? point.value - previous.value : null;
            return (
              <div key={`${point.date}-${point.value}`} className="flex items-center justify-between rounded-2xl bg-cream px-3 py-2 text-sm">
                <span className="font-bold">{formatStudioDate(point.date)}</span>
                <span>
                  {formatValue(point.value, selected.unit)}
                  {delta !== null ? ` · ${formatChange(delta, selected.unit)}` : ""}
                </span>
              </div>
            );
          })}
          {visible.length === 0 && <p className="text-sm text-muted">No entries for this measurement in the selected range.</p>}
        </div>
      </section>

      {adding && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/40 p-4 sm:items-center" onClick={closeModal}>
          <form
            className="card max-h-[90dvh] w-full max-w-lg space-y-3 overflow-y-auto p-4"
            onClick={(event) => event.stopPropagation()}
            onSubmit={(event) => void save(event)}
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="display text-2xl">Add Measurement</h2>
              <button className="btn btn-ghost" type="button" onClick={closeModal}>Close</button>
            </div>
            <p className="text-sm text-muted">Fill in any of the fields for this date.</p>
            <label className="grid gap-1 text-sm font-bold">
              Date
              <input className="field" type="date" value={form.logged_on} onChange={(e) => setForm({ ...form, logged_on: e.target.value })} />
            </label>
            <input className="field" placeholder="Body weight (lb)" value={form.weight} onChange={(e) => setForm({ ...form, weight: e.target.value })} />
            <input className="field" placeholder="Body fat %" value={form.body_fat_pct} onChange={(e) => setForm({ ...form, body_fat_pct: e.target.value })} />
            {MEASURES.filter(([key]) => key !== "weight" && key !== "body_fat_pct").map(([key, label]) => (
              <input
                key={key}
                className="field"
                placeholder={`${label} (in)`}
                value={form[key]}
                onChange={(e) => setForm({ ...form, [key]: e.target.value })}
              />
            ))}
            {clientView && (
              <div className="space-y-2 rounded-2xl bg-cream p-3">
                <p className="text-sm font-bold">Extra measurements</p>
                {[...new Set(extras.map((row) => row.name))].map((name) => (
                  <input
                    key={name}
                    className="field"
                    placeholder={`${name} (${extras.find((row) => row.name === name)?.unit || ""})`}
                    value={extraValues[name] ?? ""}
                    onChange={(e) => setExtraValues({ ...extraValues, [name]: e.target.value })}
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
              <button className="btn btn-ghost flex-1" type="button" onClick={closeModal}>Cancel</button>
            </div>
          </form>
        </div>
      )}
      {error && !adding && <p className="text-sm text-[#9b2c2c]">{error}</p>}
    </div>
  );
}

function Summary({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-cream px-2 py-3">
      <p className="text-xs font-bold uppercase tracking-[0.12em] text-muted">{label}</p>
      <p className="mt-1 font-bold">{value}</p>
    </div>
  );
}

function MeasurementChart({
  points,
  unit,
  active,
  onActive,
}: {
  points: Point[];
  unit: string;
  active: number | null;
  onActive: (index: number | null) => void;
}) {
  const width = 640;
  const height = 280;
  const pad = useMemo(() => ({ left: 48, right: 16, top: 18, bottom: 36 }), []);
  const plotted = useMemo(() => plot(points, width, height, pad), [points, pad]);
  if (points.length === 0) return <p className="text-sm text-muted">No check-in logged yet.</p>;

  const current = active !== null ? plotted.points[active] : null;
  const previous = active !== null && active > 0 ? points[active - 1] : null;
  const delta = current && previous ? points[active!].value - previous.value : null;

  function nearest(clientX: number, svg: SVGSVGElement) {
    const box = svg.getBoundingClientRect();
    const x = ((clientX - box.left) / box.width) * width;
    let best = 0;
    let distance = Infinity;
    plotted.points.forEach((point, index) => {
      const next = Math.abs(point.x - x);
      if (next < distance) {
        distance = next;
        best = index;
      }
    });
    onActive(best);
  }

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-64 w-full touch-none"
        role="img"
        aria-label="Measurement chart"
        onMouseMove={(event) => nearest(event.clientX, event.currentTarget)}
        onMouseLeave={() => onActive(null)}
        onClick={(event) => nearest(event.clientX, event.currentTarget)}
      >
        {plotted.ticks.map((tick) => (
          <g key={tick.value}>
            <line x1={pad.left} x2={width - pad.right} y1={tick.y} y2={tick.y} stroke="#e7e0d6" />
            <text x={pad.left - 8} y={tick.y + 4} textAnchor="end" fontSize="11" fill="#6b645c">
              {tick.label}
            </text>
          </g>
        ))}
        {plotted.points.length > 1 && <path d={smoothPath(plotted.points)} fill="none" stroke="#111111" strokeWidth="3" />}
        {plotted.points.map((point, index) => (
          <circle key={`${point.date}-${index}`} cx={point.x} cy={point.y} r={active === index ? 6 : 4} fill="#111111" />
        ))}
        {plotted.labels.map((label) => (
          <text key={label.date} x={label.x} y={height - 10} textAnchor="middle" fontSize="11" fill="#6b645c">
            {label.text}
          </text>
        ))}
      </svg>
      {current && active !== null && (
        <div className="pointer-events-none absolute left-3 top-3 rounded-2xl bg-charcoal px-3 py-2 text-sm text-white">
          <p className="font-bold">{formatStudioDate(points[active].date)}</p>
          <p>{formatValue(points[active].value, unit)}</p>
          <p className="text-white/70">{delta === null ? "First entry in range" : `${formatChange(delta, unit)} from previous`}</p>
        </div>
      )}
    </div>
  );
}

function pointsFor(stats: Stat[], extras: ExtraRow[], key: string): Point[] {
  if (key.startsWith("extra:")) {
    const name = key.slice(6);
    return extras
      .filter((row) => row.name === name)
      .map((row) => ({ date: dateOnly(row.logged_on), value: Number(row.value) }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }
  return stats
    .filter((row) => row[key as keyof Stat] !== null && row[key as keyof Stat] !== undefined && row[key as keyof Stat] !== "")
    .map((row) => ({ date: dateOnly(row.logged_on), value: Number(row[key as keyof Stat]) }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

function filterRange(points: Point[], range: RangeKey) {
  const days = RANGES.find(([key]) => key === range)?.[1] ?? 0;
  if (!days) return points;
  const start = addDays(studioToday(), -days);
  return points.filter((point) => point.date >= start);
}

function formatValue(value: number | undefined, unit: string) {
  if (value === undefined) return "—";
  const rounded = Math.round(value * 10) / 10;
  return unit ? `${rounded} ${unit}` : String(rounded);
}

function formatChange(value: number | null, unit: string) {
  if (value === null) return "—";
  const rounded = Math.round(value * 10) / 10;
  const sign = rounded > 0 ? "+" : "";
  return `${sign}${rounded}${unit ? ` ${unit}` : ""}`;
}

function plot(points: Point[], width: number, height: number, pad: { left: number; right: number; top: number; bottom: number }) {
  const times = points.map((point) => Date.parse(`${point.date}T12:00:00Z`));
  const values = points.map((point) => point.value);
  const minTime = Math.min(...times);
  const maxTime = Math.max(...times);
  const minValue = Math.min(...values);
  const maxValue = Math.max(...values);
  const spanTime = maxTime - minTime || 1;
  const spanValue = maxValue - minValue || 1;
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const plotted = points.map((point, index) => ({
    ...point,
    x: points.length === 1 ? pad.left + innerW / 2 : pad.left + ((times[index] - minTime) / spanTime) * innerW,
    y: pad.top + (1 - (point.value - minValue) / spanValue) * innerH,
  }));
  const ticks = [0, 0.5, 1].map((part) => {
    const value = minValue + spanValue * (1 - part);
    return {
      value,
      y: pad.top + part * innerH,
      label: String(Math.round(value * 10) / 10),
    };
  });
  const labelIndexes = points.length <= 2 ? points.map((_, index) => index) : [0, Math.floor((points.length - 1) / 2), points.length - 1];
  const labels = [...new Set(labelIndexes)].map((index) => ({
    date: points[index].date,
    x: plotted[index].x,
    text: formatStudioDate(points[index].date),
  }));
  return { points: plotted, ticks, labels };
}

function smoothPath(points: { x: number; y: number }[]) {
  if (points.length < 2) return "";
  let path = `M${points[0].x},${points[0].y}`;
  for (let index = 0; index < points.length - 1; index++) {
    const previous = points[index - 1] ?? points[index];
    const current = points[index];
    const next = points[index + 1];
    const after = points[index + 2] ?? next;
    const c1x = current.x + (next.x - previous.x) / 6;
    const c1y = current.y + (next.y - previous.y) / 6;
    const c2x = next.x - (after.x - current.x) / 6;
    const c2y = next.y - (after.y - current.y) / 6;
    path += ` C${c1x},${c1y} ${c2x},${c2y} ${next.x},${next.y}`;
  }
  return path;
}
