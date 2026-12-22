"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { NutritionDiary } from "@/components/nutrition-diary";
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
  const [stats, setStats] = useState<{ id: string; logged_on: string; weight: number | null; body_fat_pct: number | null; skeletal_muscle_mass: number | null }[]>([]);
  const [notes, setNotes] = useState("");
  const [loginEmail, setLoginEmail] = useState("");
  const [emailMessage, setEmailMessage] = useState("");

  useEffect(() => {
    void api<ClientDetail>(`/api/clients/${params.id}`).then((data) => {
      setDetail(data);
      setNotes(data.client.notes);
      setLoginEmail(data.client.email ?? "");
    });
    void api<typeof stats>(`/api/stats?clientId=${params.id}`).then(setStats);
  }, [params.id]);

  if (!detail) return <p>Loading client…</p>;

  return (
    <div className="space-y-4">
      <Link href="/coach" className="tap inline-flex items-center text-sm font-bold text-muted">Back to roster</Link>
      <h1 className="display text-4xl">{detail.client.name}</h1>
      <p className="text-muted">{detail.client.coach_name ?? "No trainer assigned"} · {detail.client.program_name ?? "No program"}{detail.client.phase_name ? ` · ${detail.client.phase_name}` : ""} · Week {detail.client.current_week}</p>
      <p className="text-sm">{detail.client.calorie_target} cal · {detail.client.protein_target}g P / {detail.client.carb_target}g C / {detail.client.fat_target}g F{detail.client.water_target_oz ? ` · ${detail.client.water_target_oz} oz water` : ""}{detail.client.steps_goal ? ` · ${detail.client.steps_goal.toLocaleString()} steps` : ""}{detail.client.body_fat_goal ? ` · ${detail.client.body_fat_goal}` : ""}</p>
      {detail.client.program_id && <Link className="btn btn-ghost" href={`/coach/programs/${detail.client.program_id}`}>Open training plan</Link>}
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
        {["workouts", "food", "stats"].map((item) => (
          <Link key={item} href={`/coach/clients/${params.id}?tab=${item}`} className={`btn ${tab === item ? "btn-primary" : "btn-ghost"}`}>
            {item === "workouts" ? "Workouts" : item === "food" ? "Food diary" : "Body stats"}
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
      {tab === "food" && <NutritionDiary clientId={params.id} mode="coach" />}
      {tab === "stats" && (
        <div className="card divide-y divide-line">
          {stats.map((row) => (
            <div key={row.id} className="grid grid-cols-2 gap-2 p-4 text-sm sm:grid-cols-4">
              <span>{formatStudioDate(row.logged_on)}</span>
              <span>{row.weight == null ? "—" : `${row.weight} lb`}</span>
              <span>{row.body_fat_pct == null ? "—" : `${row.body_fat_pct}% fat`}</span>
              <span>{row.skeletal_muscle_mass == null ? "—" : `${row.skeletal_muscle_mass} lb SMM`}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
