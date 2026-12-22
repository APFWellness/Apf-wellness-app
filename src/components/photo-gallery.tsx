"use client";

import { useMemo, useState } from "react";
import { photoAngle, type ProgressPhoto } from "@/components/photo-compare";
import { formatStudioDate } from "@/lib/dates";
import { progressPhotoSrc } from "@/lib/progress-photos";

const ANGLES = [
  ["all", "All"],
  ["front", "Front"],
  ["side", "Side"],
  ["back", "Back"],
] as const;

export function PhotoGallery({ photos }: { photos: ProgressPhoto[] }) {
  const [angle, setAngle] = useState<(typeof ANGLES)[number][0]>("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const visible = useMemo(() => {
    return photos
      .filter((photo) => progressPhotoSrc(photo))
      .filter((photo) => angle === "all" || photoAngle(photo) === angle)
      .filter((photo) => !from || photo.logged_on >= from)
      .filter((photo) => !to || photo.logged_on <= to)
      .sort((a, b) => b.logged_on.localeCompare(a.logged_on) || a.id.localeCompare(b.id));
  }, [photos, angle, from, to]);

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-end gap-2">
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
        <label className="grid gap-1 text-sm font-bold">
          From
          <input className="field" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </label>
        <label className="grid gap-1 text-sm font-bold">
          To
          <input className="field" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </label>
      </div>
      <p className="text-sm text-muted">{visible.length} photos</p>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((photo) => {
          const src = progressPhotoSrc(photo);
          return (
            <figure key={photo.id} className="card overflow-hidden">
              {src && (
                <img
                  src={src}
                  alt={photo.caption || `${photoAngle(photo) || "Progress"} photo`}
                  loading="lazy"
                  className="h-48 w-full object-cover"
                />
              )}
              <figcaption className="p-3 text-sm">
                {formatStudioDate(photo.logged_on)} · {photoAngle(photo) || "Angle not set"}
                {photo.caption ? ` · ${photo.caption}` : ""}
              </figcaption>
            </figure>
          );
        })}
      </div>
      {visible.length === 0 && <p className="text-sm text-muted">No progress photos match these filters.</p>}
    </section>
  );
}
