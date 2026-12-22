"use client";

import { useEffect, useMemo, useState } from "react";
import { formatStudioDate } from "@/lib/dates";
import { progressPhotoSrc } from "@/lib/progress-photos";

export type ProgressPhoto = {
  id: string;
  logged_on: string;
  caption: string;
  media_id: string | null;
  angle?: string | null;
  file_name?: string | null;
};

const ANGLES = [
  ["all", "All"],
  ["front", "Front"],
  ["side", "Side"],
  ["back", "Back"],
] as const;

export function photoAngle(photo: ProgressPhoto) {
  const stored = (photo.angle ?? "").trim().toLowerCase();
  if (stored === "front" || stored === "side" || stored === "back") return stored;
  const caption = photo.caption.toLowerCase();
  if (/\bfront\b/.test(caption)) return "front";
  if (/\bside\b/.test(caption)) return "side";
  if (/\bback\b/.test(caption)) return "back";
  return "";
}

function angleLabel(photo: ProgressPhoto) {
  const angle = photoAngle(photo);
  if (angle === "front") return "Front";
  if (angle === "side") return "Side";
  if (angle === "back") return "Back";
  return "Angle not set";
}

export function PhotoCompare({ photos }: { photos: ProgressPhoto[] }) {
  const [angle, setAngle] = useState<(typeof ANGLES)[number][0]>("all");
  const visible = useMemo(() => {
    const rows = photos.filter((photo) => progressPhotoSrc(photo));
    const filtered = angle === "all" ? rows : rows.filter((photo) => photoAngle(photo) === angle);
    return [...filtered].sort((a, b) => a.logged_on.localeCompare(b.logged_on) || a.id.localeCompare(b.id));
  }, [photos, angle]);
  const [leftId, setLeftId] = useState("");
  const [rightId, setRightId] = useState("");

  useEffect(() => {
    const latest = visible.at(-1);
    const latestAngle = latest ? photoAngle(latest) : "";
    const earliestMatch = latestAngle
      ? visible.find((photo) => photoAngle(photo) === latestAngle)
      : visible[0];
    setLeftId(earliestMatch?.id ?? visible[0]?.id ?? "");
    setRightId(latest?.id ?? "");
  }, [visible]);

  const left = visible.find((photo) => photo.id === leftId) ?? null;
  const right = visible.find((photo) => photo.id === rightId) ?? null;

  return (
    <section className="card space-y-3 p-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 className="display text-2xl">Compare Photos</h2>
        <div className="flex flex-wrap gap-2">
          {ANGLES.map(([value, label]) => (
            <button
              key={value}
              className={`btn ${angle === value ? "btn-primary" : "btn-ghost"}`}
              type="button"
              onClick={() => setAngle(value)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      {visible.length < 2 ? (
        <p className="text-sm text-muted">Add at least two photos to compare before and after.</p>
      ) : (
        <>
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="grid gap-1 text-sm font-bold">
              Before
              <select className="field" value={leftId} onChange={(e) => setLeftId(e.target.value)}>
                {visible.map((photo) => (
                  <option key={photo.id} value={photo.id}>
                    {formatStudioDate(photo.logged_on)} · {angleLabel(photo)}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-1 text-sm font-bold">
              After
              <select className="field" value={rightId} onChange={(e) => setRightId(e.target.value)}>
                {visible.map((photo) => (
                  <option key={photo.id} value={photo.id}>
                    {formatStudioDate(photo.logged_on)} · {angleLabel(photo)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <CompareCard label="Before" photo={left} />
            <CompareCard label="After" photo={right} />
          </div>
        </>
      )}
    </section>
  );
}

function CompareCard({ label, photo }: { label: string; photo: ProgressPhoto | null }) {
  const src = photo ? progressPhotoSrc(photo) : null;
  if (!photo || !src) {
    return <div className="rounded-2xl bg-cream p-3 text-sm text-muted">{label}: choose a photo</div>;
  }
  return (
    <figure className="overflow-hidden rounded-2xl bg-cream">
      <img src={src} alt={photo.caption || `${label} progress photo`} loading="lazy" className="aspect-[3/4] w-full object-cover" />
      <figcaption className="space-y-1 p-3 text-sm">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted">{label}</p>
        <p className="font-bold">{formatStudioDate(photo.logged_on)}</p>
        <p>{angleLabel(photo)}</p>
        <p className="text-muted">{photo.caption || "No note"}</p>
      </figcaption>
    </figure>
  );
}
