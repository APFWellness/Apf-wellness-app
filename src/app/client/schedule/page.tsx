"use client";

import { useSession } from "@/components/session";
import { WeekSchedule } from "@/components/week-schedule";

export default function ClientSchedulePage() {
  const { me } = useSession();
  const clientId = me?.prefs.active_client_id;
  if (!me) return <p>Loading schedule…</p>;
  if (!clientId) return <p className="card p-5">Choose a client to open the schedule.</p>;

  return (
    <div className="space-y-4">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Training calendar</p>
        <h1 className="display text-4xl">Schedule</h1>
        <p className="text-sm text-muted">Workouts, cardio, and check-ins for the week. Move a session to another day when you need to.</p>
      </div>
      <WeekSchedule clientId={clientId} canLogCardio from="/client/schedule" />
    </div>
  );
}
