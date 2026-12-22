"use client";

import { useEffect, useMemo, useState } from "react";
import { useSession } from "@/components/session";
import { api } from "@/lib/api";
import { formatStudioDate } from "@/lib/dates";

type Stat = {
  id?: string;
  logged_on: string;
  weight: number | null;
  body_fat_pct: number | null;
  skeletal_muscle_mass: number | null;
};
type Photo = { id: string; logged_on: string; caption: string; media_id: string | null };

export default function ProgressPage() {
  const { me } = useSession();
  const clientId = me?.prefs.active_client_id;
  const [stats, setStats] = useState<Stat[]>([]);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [form, setForm] = useState({ weight: "", body_fat_pct: "", skeletal_muscle_mass: "" });
  const [caption, setCaption] = useState("");
  const [file, setFile] = useState<File | null>(null);

  async function load() {
    if (!clientId) return;
    setStats(await api<Stat[]>(`/api/stats?clientId=${clientId}`));
    setPhotos(await api<Photo[]>(`/api/photos?clientId=${clientId}`));
  }

  useEffect(() => {
    void load();
  }, [clientId]);

  async function saveStat(event: React.FormEvent) {
    event.preventDefault();
    if (!clientId) return;
    await api("/api/stats", { method: "POST", body: JSON.stringify({ client_id: clientId, ...form }) });
    setForm({ weight: "", body_fat_pct: "", skeletal_muscle_mass: "" });
    await load();
  }

  async function savePhoto(event: React.FormEvent) {
    event.preventDefault();
    if (!clientId) return;
    let mediaId: string | undefined;
    if (file) {
      const body = new FormData();
      body.set("file", file);
      mediaId = (await api<{ id: string }>("/api/media", { method: "POST", body })).id;
    }
    await api("/api/photos", {
      method: "POST",
      body: JSON.stringify({ client_id: clientId, caption, media_id: mediaId }),
    });
    setCaption("");
    setFile(null);
    await load();
  }

  const ordered = [...stats].sort((a, b) => a.logged_on.localeCompare(b.logged_on));

  return (
    <div className="space-y-4">
      <h1 className="display text-4xl">Progress</h1>
      <Trend title="Weight" unit="lb" points={pointsFor(ordered, "weight")} />
      <Trend title="Body fat" unit="%" points={pointsFor(ordered, "body_fat_pct")} />
      <Trend title="Skeletal muscle" unit="lb" points={pointsFor(ordered, "skeletal_muscle_mass")} />
      <section className="card p-4">
        <h2 className="display text-2xl">Logged stats</h2>
        <div className="mt-3 space-y-2">
          {[...ordered].reverse().map((row) => (
            <p key={row.id ?? row.logged_on} className="rounded-2xl bg-cream px-3 py-2 text-sm">
              {formatStudioDate(row.logged_on)} · Weight {show(row.weight, "lb")} · Body fat {show(row.body_fat_pct, "%")} · Muscle {show(row.skeletal_muscle_mass, "lb")}
            </p>
          ))}
          {ordered.length === 0 && <p className="text-sm text-muted">No InBody stats logged yet.</p>}
        </div>
      </section>
      <form className="card grid gap-2 p-4" onSubmit={(event) => void saveStat(event)}>
        <h2 className="display text-2xl">Log InBody stats</h2>
        <input className="field" placeholder="Weight (lb)" value={form.weight} onChange={(e) => setForm({ ...form, weight: e.target.value })} />
        <input className="field" placeholder="Body fat %" value={form.body_fat_pct} onChange={(e) => setForm({ ...form, body_fat_pct: e.target.value })} />
        <input className="field" placeholder="Skeletal muscle mass" value={form.skeletal_muscle_mass} onChange={(e) => setForm({ ...form, skeletal_muscle_mass: e.target.value })} />
        <button className="btn btn-primary" type="submit">Save stats</button>
      </form>
      <form className="card grid gap-2 p-4" onSubmit={(event) => void savePhoto(event)}>
        <h2 className="display text-2xl">Progress photo</h2>
        <input className="field" placeholder="Caption" value={caption} onChange={(e) => setCaption(e.target.value)} />
        <input className="field" type="file" accept="image/jpeg,image/png,image/gif,image/webp" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        <button className="btn btn-blush" type="submit">Add photo entry</button>
      </form>
      <div className="grid gap-3 sm:grid-cols-2">
        {photos.map((photo) => (
          <figure key={photo.id} className="card overflow-hidden">
            {photo.media_id && <img src={`/api/media/${photo.media_id}`} alt={photo.caption || "Progress photo"} className="h-48 w-full object-cover" />}
            <figcaption className="p-3 text-sm">{formatStudioDate(photo.logged_on)} · {photo.caption || "Progress check-in"}</figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}

function pointsFor(stats: Stat[], key: "weight" | "body_fat_pct" | "skeletal_muscle_mass") {
  return stats
    .filter((row) => row[key] !== null && row[key] !== undefined)
    .map((row) => ({ x: row.logged_on, y: Number(row[key]) }));
}

function show(value: number | null, unit: string) {
  return value === null || value === undefined ? "—" : `${value} ${unit}`;
}

function Trend({ title, unit, points }: { title: string; unit: string; points: { x: string; y: number }[] }) {
  const path = useMemo(() => {
    if (points.length === 0) return "";
    const ys = points.map((p) => p.y);
    const min = Math.min(...ys);
    const max = Math.max(...ys);
    const span = max - min || 1;
    return points
      .map((point, i) => {
        const x = points.length === 1 ? 10 : (i / (points.length - 1)) * 280 + 10;
        const y = 90 - ((point.y - min) / span) * 70;
        return `${i === 0 ? "M" : "L"}${x},${y}`;
      })
      .join(" ");
  }, [points]);
  const latest = points.at(-1);
  return (
    <section className="card p-4">
      <div className="flex items-end justify-between">
        <h2 className="display text-2xl">{title}</h2>
        <p className="font-bold">{latest ? `${latest.y} ${unit}` : "—"}</p>
      </div>
      <svg viewBox="0 0 300 100" className="mt-2 h-28 w-full">
        <path d={path} fill="none" stroke="#111111" strokeWidth="3" />
      </svg>
    </section>
  );
}
