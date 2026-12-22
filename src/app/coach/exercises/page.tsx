"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";

type Exercise = {
  id: string;
  name: string;
  muscle_group: string;
  equipment: string;
  cues: string;
  video_url: string | null;
  media_id: string | null;
};

const empty = { name: "", muscle_group: "", equipment: "", cues: "", video_url: "" };

export default function ExerciseLibraryPage() {
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [q, setQ] = useState("");
  const [muscle, setMuscle] = useState("");
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);

  async function load() {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (muscle) params.set("muscle", muscle);
    setExercises(await api<Exercise[]>(`/api/exercises?${params.toString()}`));
  }

  useEffect(() => {
    void load();
  }, [q, muscle]);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    let mediaId: string | undefined;
    if (file) {
      const body = new FormData();
      body.set("file", file);
      const uploaded = await api<{ id: string }>("/api/media", { method: "POST", body });
      mediaId = uploaded.id;
    }
    const payload = { ...form, media_id: mediaId };
    if (editing) {
      await api(`/api/exercises/${editing}`, { method: "PATCH", body: JSON.stringify(payload) });
    } else {
      await api("/api/exercises", { method: "POST", body: JSON.stringify(payload) });
    }
    setForm(empty);
    setEditing(null);
    setFile(null);
    await load();
  }

  return (
    <div className="space-y-5">
      <h1 className="display text-4xl">Exercise library</h1>
      <div className="grid gap-2 sm:grid-cols-2">
        <input className="field" placeholder="Search exercises or cues" value={q} onChange={(e) => setQ(e.target.value)} />
        <input className="field" placeholder="Filter by muscle group" value={muscle} onChange={(e) => setMuscle(e.target.value)} />
      </div>
      <form className="card grid gap-3 p-4" onSubmit={(event) => void save(event)}>
        <h2 className="display text-2xl">{editing ? "Edit exercise" : "Add exercise"}</h2>
        <input className="field" placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        <input className="field" placeholder="Muscle group" value={form.muscle_group} onChange={(e) => setForm({ ...form, muscle_group: e.target.value })} />
        <input className="field" placeholder="Equipment" value={form.equipment} onChange={(e) => setForm({ ...form, equipment: e.target.value })} />
        <textarea className="field min-h-24" placeholder="Coaching cues" value={form.cues} onChange={(e) => setForm({ ...form, cues: e.target.value })} />
        <input className="field" placeholder="Video URL" value={form.video_url} onChange={(e) => setForm({ ...form, video_url: e.target.value })} />
        <input className="field" type="file" accept="video/mp4,video/webm,video/quicktime,image/jpeg,image/png,image/gif,image/webp" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        <button className="btn btn-primary" type="submit">{editing ? "Save changes" : "Add to library"}</button>
      </form>
      <div className="grid gap-3">
        {exercises.map((exercise) => (
          <article key={exercise.id} className="card p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="display text-2xl">{exercise.name}</h2>
                <p className="text-sm text-muted">{exercise.muscle_group} · {exercise.equipment}</p>
              </div>
              <button
                className="btn btn-ghost"
                onClick={() => {
                  setEditing(exercise.id);
                  setForm({
                    name: exercise.name,
                    muscle_group: exercise.muscle_group,
                    equipment: exercise.equipment,
                    cues: exercise.cues,
                    video_url: exercise.video_url ?? "",
                  });
                }}
              >
                Edit
              </button>
            </div>
            <p className="mt-3 text-sm">{exercise.cues}</p>
            {exercise.video_url && <p className="mt-2 truncate text-xs text-muted">{exercise.video_url}</p>}
            {exercise.media_id && (
              <video className="mt-3 w-full rounded-2xl" controls src={`/api/media/${exercise.media_id}`} />
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
