"use client";

import { useState } from "react";
import { AddMeasurementModal } from "@/components/add-measurement-modal";
import { CheckInFormModal } from "@/components/check-in-form";

export type CheckInTask = {
  series_id: string;
  title: string;
  instructions: string;
  original_on: string;
  scheduled_on: string;
  form_submitted: boolean;
  completed: boolean;
  weight_logged: boolean;
  measurements_logged: boolean;
  submission_id?: string | null;
  repeat_mode?: string;
  future_count?: number;
};

export function CheckInTaskCard({
  clientId,
  task,
  onChanged,
}: {
  clientId: string;
  task: CheckInTask;
  onChanged: () => void;
}) {
  const [measureOpen, setMeasureOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(false);

  return (
    <article className={`rounded-2xl p-4 ${task.completed ? "bg-[#e5f3ea]" : "bg-[#fbf6ee]"}`}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted">Accountability Check-In</p>
          <h3 className="display text-2xl">{task.title}</h3>
        </div>
        <span className="chip bg-white">{task.completed ? "Complete" : "Due"}</span>
      </div>
      <p className="mt-2 text-sm">{task.instructions}</p>
      <p className="mt-2 text-sm text-muted">
        Measurements: {task.weight_logged || task.measurements_logged ? "logged" : "not yet"} · Form: {task.form_submitted ? "submitted" : "not yet"}
      </p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <button className="btn btn-primary" type="button" onClick={() => setMeasureOpen(true)}>
          Log Measurements & Weight
        </button>
        <button className="btn btn-blush" type="button" onClick={() => setFormOpen(true)}>
          Open Check-In Form
        </button>
      </div>
      {measureOpen && (
        <AddMeasurementModal
          clientId={clientId}
          date={task.scheduled_on}
          onClose={() => setMeasureOpen(false)}
          onSaved={() => {
            setMeasureOpen(false);
            onChanged();
          }}
        />
      )}
      {formOpen && (
        <CheckInFormModal
          clientId={clientId}
          seriesId={task.series_id}
          scheduledOn={task.scheduled_on}
          onClose={() => setFormOpen(false)}
          onSaved={onChanged}
        />
      )}
    </article>
  );
}
