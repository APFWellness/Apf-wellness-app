"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { NutritionDiary } from "@/components/nutrition-diary";
import { BodyStatsPanel } from "@/components/body-stats-panel";
import { PhotoCompare, type ProgressPhoto } from "@/components/photo-compare";
import { CoachMacroControls } from "@/components/macro-controls";
import { api } from "@/lib/api";
import { formatStudioDate } from "@/lib/dates";

type ClientDetail = {
  client: {
    id: string;
    name: string;
    email: string;
    coach_name: string;
    program_name: string | null;
    program_id: string | null;
    phase_name: string | null;
    notes: string;
    current_week: number;
    calorie_target: number;
    protein_target: number;
    carb_target: number;
    fat_target: number;
    steps_goal: number | null;
    body_fat_goal: string;
    water_target_oz: number;
  };
  sessions: { id: string; workout_name: string; status: string; started_at: string; week_number: number }[];
};

export default function CoachClientPage() {
  const params = useParams<{ id: string }>();
  const search = useSearchParams();
  const tab = search.get("tab") || "workouts";
  const [detail, setDetail] = useState<ClientDetail | null>(null);
  const [notes, setNotes] = useState("");
  const [loginEmail, setLoginEmail] = useState("");
  const [emailMessage, setEmailMessage] = useState("");
  const [masters, setMasters] = useState<{ id: string; name: string }[]>([]);
  const [masterId, setMasterId] = useState("");
  const [programMessage, setProgramMessage] = useState("");
  const [photos, setPhotos] = useState<ProgressPhoto[]>([]);

  async function loadClient() {
    const data = await api<ClientDetail>(`/api/clients/${params.id}`);
    setDetail(data);
    setNotes(data.client.notes);
    setLoginEmail(data.client.email ?? "");
  }

  useEffect(() => {
    void loadClient();
    void api<{ id: string; name: string }[]>("/api/programs?kind=master").then((rows) => {
      setMasters(rows);
      setMasterId((current) => current || rows[0]?.id || "");
    });
    void api<ProgressPhoto[]>(`/api/photos?clientId=${params.id}`).then(setPhotos);
  }, [params.id]);

  if (!detail) return <p>Loading client…</p>;

  return (
    <div className="space-y-4">
      <Link href="/coach" className="tap inline-flex items-center text-sm font-bold text-muted">Back to roster</Link>
      <h1 className="display text-4xl">{detail.client.name}</h1>
      <p className="text-muted">{detail.client.coach_name ?? "No trainer assigned"} · {detail.client.program_name ?? "No program"}{detail.client.phase_name ? ` · ${detail.client.phase_name}` : ""} · Week {detail.client.current_week}</p>
      <p className="text-sm">{detail.client.calorie_target} cal · {detail.client.protein_target}g P / {detail.client.carb_target}g C / {detail.client.fat_target}g F{detail.client.water_target_oz ? ` · ${detail.client.water_target_oz} oz water` : ""}{detail.client.steps_goal ? ` · ${detail.client.steps_goal.toLocaleString()} steps` : ""}{detail.client.body_fat_goal ? ` · ${detail.client.body_fat_goal}` : ""}</p>
      <section className="card space-y-3 p-4">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Program</p>
        <h2 className="display text-2xl">{detail.client.program_name ?? "No personal program yet"}</h2>
        <p className="text-sm text-muted">This client’s plan stays on this profile. Shared master programs are assigned as a personal copy.</p>
        {detail.client.program_id && (
          <Link className="btn btn-ghost" href={`/coach/programs/${detail.client.program_id}`}>Open training plan</Link>
        )}
        <div className="flex flex-col gap-2 sm:flex-row">
          <select className="field" value={masterId} onChange={(e) => setMasterId(e.target.value)}>
            {masters.map((program) => (
              <option key={program.id} value={program.id}>{program.name}</option>
            ))}
          </select>
          <button
            className="btn btn-primary"
            type="button"
            onClick={() => {
              if (!masterId) return;
              setProgramMessage("");
              void api(`/api/programs/${masterId}/assign`, {
                method: "POST",
                body: JSON.stringify({ client_id: params.id, current_week: detail.client.current_week || 1 }),
              })
                .then(() => loadClient())
                .then(() => setProgramMessage("Master program assigned as this client’s personal program."))
                .catch((err: Error) => setProgramMessage(err.message));
            }}
          >
            Assign Master Program
          </button>
        </div>
        {programMessage && <p className="text-sm text-muted">{programMessage}</p>}
      </section>
      <form
        className="card space-y-3 p-4"
        onSubmit={(event) => {
          event.preventDefault();
          setEmailMessage("");
          void api(`/api/clients/${params.id}`, { method: "PATCH", body: JSON.stringify({ email: loginEmail }) })
            .then(() => setEmailMessage(loginEmail ? "Client login email saved. They can sign in with the Client role." : "Enter an email to enable client sign-in."))
            .catch((err: Error) => setEmailMessage(err.message));
        }}
      >
        <label className="text-sm font-bold" htmlFor="client-login-email">Set client login email</label>
        <input
          id="client-login-email"
          className="field"
          type="email"
          value={loginEmail}
          onChange={(event) => setLoginEmail(event.target.value)}
          placeholder="Client login email"
          required
        />
        <button className="btn btn-blush" type="submit">Save login email</button>
        {emailMessage && <p className="text-sm text-muted">{emailMessage}</p>}
      </form>
      <div className="flex gap-2 overflow-x-auto">
        {["workouts", "food", "stats", "progress"].map((item) => (
          <Link key={item} href={`/coach/clients/${params.id}?tab=${item}`} className={`btn ${tab === item ? "btn-primary" : "btn-ghost"}`}>
            {item === "workouts" ? "Workouts" : item === "food" ? "Food diary" : item === "stats" ? "Body stats" : "Progress"}
          </Link>
        ))}
        <Link href={`/coach/messages?client=${params.id}`} className="btn btn-ghost">Messages</Link>
      </div>
      {tab !== "food" && (
        <form
          className="card space-y-3 p-4"
          onSubmit={(event) => {
            event.preventDefault();
            void api(`/api/clients/${params.id}`, { method: "PATCH", body: JSON.stringify({ notes }) });
          }}
        >
          <label className="text-sm font-bold">Coach notes</label>
          <textarea className="field min-h-24" value={notes} onChange={(e) => setNotes(e.target.value)} />
          <button className="btn btn-blush" type="submit">Save notes</button>
        </form>
      )}
      {tab === "workouts" && (
        <div className="card divide-y divide-line">
          {detail.sessions.length === 0 && <p className="p-4 text-muted">No sessions logged yet.</p>}
          {detail.sessions.map((session) => (
            <div key={session.id} className="flex items-center justify-between p-4">
              <div>
                <p className="font-bold">{session.workout_name}</p>
                <p className="text-sm text-muted">Week {session.week_number} · {new Date(session.started_at).toLocaleString()}</p>
              </div>
              <span className="chip bg-cream">{session.status === "in_progress" ? "In progress" : session.status === "completed" ? "Completed" : session.status}</span>
            </div>
          ))}
        </div>
      )}
      {tab !== "food" && <CoachMacroControls clientId={params.id} onSaved={() => undefined} />}
      {tab === "food" && <NutritionDiary clientId={params.id} mode="coach" />}
      {tab === "stats" && <BodyStatsPanel clientId={params.id} />}
      {tab === "progress" && (
        <div className="space-y-4">
          <PhotoCompare photos={photos} />
          <div className="grid gap-3 sm:grid-cols-2">
            {photos.map((photo) => (
              <figure key={photo.id} className="card overflow-hidden">
                {photo.media_id && <img src={`/api/media/${photo.media_id}`} alt={photo.caption || "Progress photo"} className="h-48 w-full object-cover" />}
                <figcaption className="p-3 text-sm">{formatStudioDate(photo.logged_on)} · {photo.angle || "Angle not set"} · {photo.caption || "Progress check-in"}</figcaption>
              </figure>
            ))}
            {photos.length === 0 && <p className="text-sm text-muted">No progress photos yet.</p>}
          </div>
        </div>
      )}
    </div>
  );
}
