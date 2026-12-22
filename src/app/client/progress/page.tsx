"use client";

import { useEffect, useState } from "react";
import { useSession } from "@/components/session";
import { BodyStatsPanel } from "@/components/body-stats-panel";
import { CustomMeasurements } from "@/components/custom-measurements";
import { api } from "@/lib/api";
import { formatStudioDate } from "@/lib/dates";

type Photo = { id: string; logged_on: string; caption: string; media_id: string | null };

export default function ProgressPage() {
  const { me } = useSession();
  const clientId = me?.prefs.active_client_id;
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [caption, setCaption] = useState("");
  const [file, setFile] = useState<File | null>(null);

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
      body: JSON.stringify({ client_id: clientId, caption, media_id: mediaId }),
    });
    setCaption("");
    setFile(null);
    await load();
  }

  if (!clientId) return <p>Choose a client to see progress.</p>;

  return (
    <div className="space-y-4">
      <h1 className="display text-4xl">Progress</h1>
      <BodyStatsPanel clientId={clientId} />
      {me?.viewer.kind === "client" && <CustomMeasurements />}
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
