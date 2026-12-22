"use client";

import { useEffect, useState } from "react";
import { useSession } from "@/components/session";
import { BodyStatsPanel } from "@/components/body-stats-panel";
import { CustomMeasurements } from "@/components/custom-measurements";
import { PhotoCompare, type ProgressPhoto } from "@/components/photo-compare";
import { PhotoGallery } from "@/components/photo-gallery";
import { api } from "@/lib/api";
import { CheckInFormModal } from "@/components/check-in-form";
import { CheckInHistory } from "@/components/check-in-history";

type Photo = ProgressPhoto;

export default function ProgressPage() {
  const { me } = useSession();
  const clientId = me?.prefs.active_client_id;
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [caption, setCaption] = useState("");
  const [angle, setAngle] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [checkInOpen, setCheckInOpen] = useState(false);

  async function load() {
    if (!clientId) return;
    setPhotos(await api<Photo[]>(`/api/photos?clientId=${clientId}`));
  }

  useEffect(() => {
    void load();
  }, [clientId]);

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
      body: JSON.stringify({ client_id: clientId, caption, media_id: mediaId, angle }),
    });
    setCaption("");
    setAngle("");
    setFile(null);
    await load();
  }

  if (!clientId) return <p>Choose a client to see progress.</p>;

  return (
    <div className="space-y-4">
      <h1 className="display text-4xl">Progress</h1>
      {me?.viewer.kind === "client" && (
        <button className="btn btn-blush w-full" type="button" onClick={() => setCheckInOpen(true)}>
          Check-In Form
        </button>
      )}
      <BodyStatsPanel clientId={clientId} />
      {me?.viewer.kind === "client" && <CheckInHistory clientId={clientId} />}
      {checkInOpen && (
        <CheckInFormModal clientId={clientId} onClose={() => setCheckInOpen(false)} />
      )}
      {me?.viewer.kind === "client" && <CustomMeasurements />}
      <PhotoCompare photos={photos} />
      <form className="card grid gap-2 p-4" onSubmit={(event) => void savePhoto(event)}>
        <h2 className="display text-2xl">Progress photo</h2>
        <input className="field" placeholder="Caption" value={caption} onChange={(e) => setCaption(e.target.value)} />
        <select className="field" value={angle} onChange={(e) => setAngle(e.target.value)}>
          <option value="">Angle</option>
          <option value="front">Front</option>
          <option value="side">Side</option>
          <option value="back">Back</option>
        </select>
        <input className="field" type="file" accept="image/jpeg,image/png,image/gif,image/webp" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        <button className="btn btn-blush" type="submit">Add photo entry</button>
      </form>
      <PhotoGallery photos={photos} />
    </div>
  );
}
