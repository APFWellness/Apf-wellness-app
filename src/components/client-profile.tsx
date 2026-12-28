"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { isManagerRole } from "@/lib/client-access";
import { useSession } from "@/components/session";

export type ClientProfile = {
  id: string;
  name: string;
  email: string;
  phone: string;
  date_of_birth: string | null;
  gender: string;
  height_cm: number | null;
  preferred_units: "imperial" | "metric";
  emergency_contact_name: string;
  emergency_contact_phone: string;
  fitness_goals: string;
  health_notes: string;
  avatar_media_id: string | null;
  assigned_trainer_id: string | null;
  assigned_trainer_name: string | null;
};

const GENDERS = ["", "Woman", "Man", "Non-binary", "Prefer not to say"];

function inchesFromCm(cm: number | null) {
  if (!cm) return "";
  return String(Math.round((cm / 2.54) * 10) / 10);
}

function cmFromInches(inches: number) {
  return Math.round(inches * 2.54 * 10) / 10;
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function ClientProfileForm({
  clientId,
  canAssignTrainer = false,
}: {
  clientId: string;
  canAssignTrainer?: boolean;
}) {
  const { me } = useSession();
  const [profile, setProfile] = useState<ClientProfile | null>(null);
  const [height, setHeight] = useState("");
  const [trainers, setTrainers] = useState<{ id: string; name: string }[]>([]);
  const [assignedTrainer, setAssignedTrainer] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const manager = me?.viewer.kind !== "client" && isManagerRole(me?.viewer.role);

  async function load() {
    const data = await api<ClientProfile>(`/api/profile?clientId=${clientId}`);
    setProfile(data);
    setAssignedTrainer(data.assigned_trainer_id ?? "");
    setHeight(data.preferred_units === "metric" ? (data.height_cm ? String(data.height_cm) : "") : inchesFromCm(data.height_cm));
  }

  useEffect(() => {
    void load().catch((err: Error) => setError(err.message));
    if (canAssignTrainer) {
      void api<{ id: string; name: string }[]>("/api/trainers").then(setTrainers).catch(() => setTrainers([]));
    }
  }, [clientId, canAssignTrainer]);

  if (!profile) return <p>{error || "Loading profile…"}</p>;

  function patch(next: Partial<ClientProfile>) {
    setProfile((current) => (current ? { ...current, ...next } : current));
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!profile) return;
    setMessage("");
    setError("");
    const heightValue = Number(height);
    const heightCm = !height
      ? null
      : profile.preferred_units === "metric"
        ? heightValue
        : cmFromInches(heightValue);
    try {
      const saved = await api<ClientProfile>("/api/profile", {
        method: "PATCH",
        body: JSON.stringify({
          client_id: clientId,
          name: profile.name,
          email: profile.email,
          phone: profile.phone,
          date_of_birth: profile.date_of_birth,
          gender: profile.gender,
          height_cm: heightCm,
          preferred_units: profile.preferred_units,
          emergency_contact_name: profile.emergency_contact_name,
          emergency_contact_phone: profile.emergency_contact_phone,
          fitness_goals: profile.fitness_goals,
          health_notes: profile.health_notes,
          avatar_media_id: profile.avatar_media_id,
          ...(canAssignTrainer ? { assigned_trainer_id: assignedTrainer } : {}),
        }),
      });
      setProfile(saved);
      setMessage("Profile saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save profile");
    }
  }

  async function uploadAvatar(file: File | null) {
    if (!file || !profile) return;
    setError("");
    try {
      const body = new FormData();
      body.set("file", file);
      const media = await api<{ id: string }>("/api/media", { method: "POST", body });
      patch({ avatar_media_id: media.id });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not upload that photo");
    }
  }

  return (
    <form className="space-y-4" onSubmit={(event) => void save(event)}>
      <section className="card space-y-3 p-4">
        <div className="flex items-center gap-4">
          {profile.avatar_media_id ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={`/api/media/${profile.avatar_media_id}`}
              alt=""
              className="h-20 w-20 rounded-full object-cover"
            />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-blush text-xl font-bold">
              {initials(profile.name) || "APF"}
            </div>
          )}
          <label className="grid flex-1 gap-1 text-sm font-bold">
            Profile photo
            <input className="field" type="file" accept="image/jpeg,image/png,image/gif,image/webp" onChange={(e) => void uploadAvatar(e.target.files?.[0] ?? null)} />
          </label>
        </div>
        <label className="grid gap-1 text-sm font-bold">
          Full name
          <input className="field" value={profile.name} onChange={(e) => patch({ name: e.target.value })} required />
        </label>
        <label className="grid gap-1 text-sm font-bold">
          Email
          <input className="field" type="email" value={profile.email} onChange={(e) => patch({ email: e.target.value })} />
        </label>
        <label className="grid gap-1 text-sm font-bold">
          Phone number
          <input className="field" value={profile.phone} onChange={(e) => patch({ phone: e.target.value })} />
        </label>
        <label className="grid gap-1 text-sm font-bold">
          Date of birth
          <input className="field" type="date" value={profile.date_of_birth ?? ""} onChange={(e) => patch({ date_of_birth: e.target.value || null })} />
        </label>
        <label className="grid gap-1 text-sm font-bold">
          Gender
          <select className="field" value={profile.gender} onChange={(e) => patch({ gender: e.target.value })}>
            {GENDERS.map((item) => (
              <option key={item || "blank"} value={item}>{item || "Select"}</option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm font-bold">
          Preferred units
          <select
            className="field"
            value={profile.preferred_units}
            onChange={(e) => {
              const units = e.target.value === "metric" ? "metric" : "imperial";
              const current = Number(height);
              if (height && Number.isFinite(current)) {
                setHeight(units === "metric" ? String(cmFromInches(profile.preferred_units === "imperial" ? current : current / 2.54)) : inchesFromCm(profile.preferred_units === "metric" ? current : current * 2.54));
              }
              patch({ preferred_units: units });
            }}
          >
            <option value="imperial">lbs / in</option>
            <option value="metric">kg / cm</option>
          </select>
        </label>
        <label className="grid gap-1 text-sm font-bold">
          Height ({profile.preferred_units === "metric" ? "cm" : "in"})
          <input className="field" inputMode="decimal" value={height} onChange={(e) => setHeight(e.target.value)} />
        </label>
      </section>

      <section className="card space-y-3 p-4">
        <h2 className="display text-2xl">Emergency contact</h2>
        <label className="grid gap-1 text-sm font-bold">
          Name
          <input className="field" value={profile.emergency_contact_name} onChange={(e) => patch({ emergency_contact_name: e.target.value })} />
        </label>
        <label className="grid gap-1 text-sm font-bold">
          Phone
          <input className="field" value={profile.emergency_contact_phone} onChange={(e) => patch({ emergency_contact_phone: e.target.value })} />
        </label>
      </section>

      <section className="card space-y-3 p-4">
        <label className="grid gap-1 text-sm font-bold">
          Fitness goals
          <textarea className="field min-h-24" value={profile.fitness_goals} onChange={(e) => patch({ fitness_goals: e.target.value })} />
        </label>
        <label className="grid gap-1 text-sm font-bold">
          Health conditions, injuries, and notes
          <textarea className="field min-h-24" value={profile.health_notes} onChange={(e) => patch({ health_notes: e.target.value })} />
        </label>
      </section>

      {canAssignTrainer && (
        <section className="card space-y-3 p-4">
          <label className="text-sm font-bold" htmlFor="profile-assigned-trainer">Assigned Trainer</label>
          <select
            id="profile-assigned-trainer"
            className="field"
            value={assignedTrainer}
            onChange={(event) => setAssignedTrainer(event.target.value)}
          >
            <option value="">Unassigned (All Trainers)</option>
            {trainers.map((trainer) => (
              <option key={trainer.id} value={trainer.id}>{trainer.name}</option>
            ))}
          </select>
          <p className="text-sm text-muted">
            {manager
              ? "Managers can assign any trainer or leave the client unassigned."
              : "Trainers can see the assignment. If the client is unassigned, you can assign them to yourself or leave them unassigned."}
          </p>
        </section>
      )}

      {!canAssignTrainer && (
        <p className="text-sm text-muted">Assigned trainer: {profile.assigned_trainer_name ?? "Unassigned"}</p>
      )}

      <button className="btn btn-primary w-full" type="submit">Save profile</button>
      {message && <p className="text-sm text-muted">{message}</p>}
      {error && <p className="text-sm text-[#9b2c2c]">{error}</p>}
    </form>
  );
}
