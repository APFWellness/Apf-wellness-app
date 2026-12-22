"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";

type Program = {
  id: string;
  name: string;
  description: string;
  days_per_week: number;
  duration_weeks: number;
  phase_name: string | null;
  phase_weeks: number | null;
  workout_count: number;
  client_count: number;
  optional_saturday?: string;
  program_kind?: string;
};

export default function ProgramsPage() {
  const [programs, setPrograms] = useState<Program[]>([]);
  const [name, setName] = useState("");
  const [days, setDays] = useState(4);

  async function load() {
    setPrograms(await api<Program[]>("/api/programs"));
  }

  useEffect(() => {
    void load();
  }, []);

  async function create(event: React.FormEvent) {
    event.preventDefault();
    const created = await api<{ program: { id: string } }>("/api/programs", {
      method: "POST",
      body: JSON.stringify({ name, days_per_week: days, duration_weeks: 4, description: "Custom APF program" }),
    });
    window.location.href = `/coach/programs/${created.program.id}`;
  }

  return (
    <div className="space-y-5">
      <h1 className="display text-4xl">Program builder</h1>
      <form className="card grid gap-3 p-4 sm:grid-cols-[1fr_120px_auto]" onSubmit={(event) => void create(event)}>
        <input className="field" placeholder="New program name" value={name} onChange={(e) => setName(e.target.value)} required />
        <input className="field" type="number" min={1} max={7} value={days} onChange={(e) => setDays(Number(e.target.value))} />
        <button className="btn btn-primary" type="submit">Create</button>
      </form>
      <div className="grid gap-3">
        {programs.map((program) => (
          <Link key={program.id} href={`/coach/programs/${program.id}`} className="card block p-4">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted">{program.program_kind === "client" ? "Client program" : "Master program"}</p>
            <h2 className="display text-2xl">{program.name}</h2>
            <p className="mt-1 text-sm text-muted">{program.description || "No program notes yet."}</p>
            <p className="mt-3 text-sm font-bold">
              {program.phase_name ?? "Phase 1"} · {program.phase_weeks ?? program.duration_weeks} weeks · {program.days_per_week} days · {program.workout_count} workouts · {program.client_count} clients
            </p>
            {program.optional_saturday ? <p className="mt-1 text-sm text-muted">Saturday: {program.optional_saturday}</p> : null}
          </Link>
        ))}
      </div>
    </div>
  );
}
