"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { CoachNutritionReview } from "@/components/coach-nutrition-review";
import { BodyStatsPanel } from "@/components/body-stats-panel";
import { PhotoCompare, type ProgressPhoto } from "@/components/photo-compare";
import { PhotoGallery } from "@/components/photo-gallery";
import { MonthCalendar } from "@/components/month-calendar";
import { WeekSchedule } from "@/components/week-schedule";
import { CoachMacroControls } from "@/components/macro-controls";
import { ClientProfileForm } from "@/components/client-profile";
import { CheckInHistory } from "@/components/check-in-history";
import { ClientAccessCard } from "@/components/client-access-card";
import { TrainerMeasurementsPanel } from "@/components/trainer-measurements-panel";
import { ClientGoals } from "@/components/client-goals";
import { api } from "@/lib/api";

type ClientDetail = {
  client: {
    id: string;
    name: string;
    email: string;
    coach_name: string;
    assigned_trainer_id?: string | null;
    assigned_trainer_name?: string | null;
    program_name: string | null;
    program_id: string | null;
    phase_name: string | null;
    notes: string;
    status?: string;
    current_week: number;
    calorie_target: number;
    protein_target: number;
    carb_target: number;
    fat_target: number;
    steps_goal: number | null;
    body_fat_goal: string;
    water_target_oz: number;
  };
  sessions: {
    id: string;
    workout_id: string;
    workout_name: string;
    status: string;
    started_at: string;
    week_number: number;
    notes?: string;
    substitutions?: { substitute_exercise_name: string; original_exercise_name: string }[];
    source?: string;
  }[];
  client_cardio?: { id: string; activity: string; scheduled_on: string; completed: boolean }[];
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
  const [trainers, setTrainers] = useState<{ id: string; name: string }[]>([]);
  const [assignedTrainer, setAssignedTrainer] = useState("");
  const [assignMessage, setAssignMessage] = useState("");

  async function loadClient() {
    const data = await api<ClientDetail>(`/api/clients/${params.id}`);
    setDetail(data);
    setNotes(data.client.notes);
    setLoginEmail(data.client.email ?? "");
    setAssignedTrainer(data.client.assigned_trainer_id ?? "");
  }

  useEffect(() => {
    void loadClient();
    void api<{ id: string; name: string }[]>("/api/programs?kind=master").then((rows) => {
      setMasters(rows);
      setMasterId((current) => current || rows[0]?.id || "");
    });
    void api<ProgressPhoto[]>(`/api/photos?clientId=${params.id}`).then(setPhotos);
    void api<{ id: string; name: string }[]>("/api/trainers").then(setTrainers).catch(() => setTrainers([]));
  }, [params.id]);

  if (!detail) return <p>Loading client…</p>;

  return (
    <div className="space-y-4">
      <Link href="/coach/clients" className="tap inline-flex items-center text-sm font-bold text-muted">Back to roster</Link>
      <h1 className="display text-4xl">{detail.client.name}</h1>
      <p className="text-muted">{detail.client.assigned_trainer_name ?? "Unassigned (All Trainers)"} · {detail.client.program_name ?? "No program"}{detail.client.phase_name ? ` · ${detail.client.phase_name}` : ""} · Week {detail.client.current_week}</p>
      <section className="card space-y-3 p-4">
        <label className="text-sm font-bold" htmlFor="assigned-trainer">Assigned Trainer</label>
        <select
          id="assigned-trainer"
          className="field"
          value={assignedTrainer}
          onChange={(event) => setAssignedTrainer(event.target.value)}
        >
          <option value="">Unassigned (All Trainers)</option>
          {trainers.map((trainer) => (
            <option key={trainer.id} value={trainer.id}>{trainer.name}</option>
          ))}
        </select>
        <button
          className="btn btn-primary"
          type="button"
          onClick={() => {
            setAssignMessage("");
            void api(`/api/clients/${params.id}`, {
              method: "PATCH",
              body: JSON.stringify({ assigned_trainer_id: assignedTrainer }),
            })
              .then(() => loadClient())
              .then(() => setAssignMessage("Assigned trainer saved."))
              .catch((err: Error) => setAssignMessage(err.message));
          }}
        >
          Save assigned trainer
        </button>
        {assignMessage && <p className="text-sm text-muted">{assignMessage}</p>}
      </section>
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
        {["profile", "workouts", "calendar", "checkins", "food", "stats", "trainer-measurements", "progress"].map((item) => (
          <Link key={item} href={`/coach/clients/${params.id}?tab=${item}`} className={`btn ${tab === item ? "btn-primary" : "btn-ghost"}`}>
            {item === "profile" ? "Profile" : item === "workouts" ? "Workouts" : item === "calendar" ? "Calendar" : item === "checkins" ? "Check-Ins" : item === "food" ? "Nutrition" : item === "stats" ? "Body stats" : item === "trainer-measurements" ? "Trainer Measurements" : "Progress"}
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
      {tab === "profile" && <ClientProfileForm clientId={params.id} canAssignTrainer />}
      {tab === "profile" && detail && (
        <ClientAccessCard clientId={params.id} status={detail.client.status ?? "active"} onChanged={() => void loadClient()} />
      )}
      {tab === "workouts" && <WeekSchedule clientId={params.id} canManageCheckIns />}
      {tab === "calendar" && <MonthCalendar clientId={params.id} />}
      {tab === "checkins" && <CheckInHistory clientId={params.id} />}
      {tab === "checkins" && <CheckInNoteHistory clientId={params.id} />}
      {tab === "progress" && <ClientGoals clientId={params.id} />}
      {tab === "workouts" && (
        <div className="card divide-y divide-line">
          {detail.sessions.length === 0 && !(detail.client_cardio ?? []).length && <p className="p-4 text-muted">No sessions logged yet.</p>}
          {(detail.client_cardio ?? []).map((item) => (
            <div key={item.id} className="p-4">
              <p className="font-bold">{item.activity}</p>
              <p className="text-sm text-muted">Client workout · Cardio · {String(item.scheduled_on).slice(0, 10)}{item.completed ? " · Completed" : ""}</p>
            </div>
          ))}
          {detail.sessions.map((session) => (
            <Link
              key={session.id}
              className="flex items-center justify-between p-4"
              href={`/client/workout?workoutId=${session.workout_id ?? ""}&sessionId=${session.id}&clientId=${params.id}`}
            >
              <div>
                <p className="font-bold">{session.workout_name}</p>
                <p className="text-sm text-muted">
                  {session.source === "client" ? "Client workout · Strength · " : ""}
                  Week {session.week_number} · {new Date(session.started_at).toLocaleString()}
                </p>
                {session.notes ? <p className="text-sm">Note: {session.notes}</p> : null}
                {(session.substitutions ?? []).map((swap) => (
                  <p key={`${swap.substitute_exercise_name}-${swap.original_exercise_name}`} className="text-sm">
                    {swap.substitute_exercise_name} (Substituted for {swap.original_exercise_name})
                  </p>
                ))}
              </div>
              <span className="chip bg-cream">{session.status === "in_progress" ? "In progress" : session.status === "completed" ? "Completed" : session.status}</span>
            </Link>
          ))}
        </div>
      )}
      {tab !== "food" && tab !== "calendar" && <CoachMacroControls clientId={params.id} onSaved={() => undefined} />}
      {tab === "food" && <CoachNutritionReview clientId={params.id} />}
      {tab === "stats" && <BodyStatsPanel clientId={params.id} />}
      {tab === "trainer-measurements" && <TrainerMeasurementsPanel clientId={params.id} />}
      {tab === "progress" && (
        <div className="space-y-4">
          <ClientGoals clientId={params.id} />
          <BodyStatsPanel clientId={params.id} />
          <PhotoCompare photos={photos} />
          <PhotoGallery photos={photos} />
        </div>
      )}
      <ProgramEndingNotice clientId={params.id} />
    </div>
  );
}

function CheckInNoteHistory({ clientId }: { clientId: string }) {
  const [rows, setRows] = useState<{ id: string; scheduled_on: string; title: string; notes: string; done: boolean }[]>([]);
  useEffect(() => {
    void api<typeof rows>(`/api/check-in-notes?clientId=${clientId}`).then(setRows).catch(() => setRows([]));
  }, [clientId]);
  return (
    <section className="card space-y-2 p-4">
      <h2 className="display text-2xl">Check-in notes</h2>
      {rows.length === 0 ? <p className="text-sm text-muted">No trainer notes yet.</p> : null}
      {rows.map((row) => (
        <article key={row.id} className="rounded-2xl bg-cream p-3 text-sm">
          <p className="font-bold">{row.scheduled_on} · {row.title}{row.done ? " · Done" : ""}</p>
          <p>{row.notes}</p>
        </article>
      ))}
    </section>
  );
}

function ProgramEndingNotice({ clientId }: { clientId: string }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    void api<{ ending_soon: boolean }>(`/api/subscriptions?clientId=${clientId}`)
      .then((data) => setShow(Boolean(data.ending_soon)))
      .catch(() => setShow(false));
  }, [clientId]);
  if (!show) return null;
  return <p className="card p-4 text-sm">This client has 7 days or less left in the current program, and no new program is lined up.</p>;
}
