"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { CheckInFormModal, type CheckInSubmission } from "@/components/check-in-form";
import { api } from "@/lib/api";
import { formatStudioDate } from "@/lib/dates";

export function CheckInHistory({ clientId }: { clientId: string }) {
  const search = useSearchParams();
  const submissionId = search.get("submission") || "";
  const [rows, setRows] = useState<CheckInSubmission[]>([]);
  const [open, setOpen] = useState<CheckInSubmission | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    void api<CheckInSubmission[]>(`/api/check-in-submissions?clientId=${clientId}`)
      .then((next) => {
        setRows(next);
        setOpen(next.find((row) => row.id === submissionId) ?? null);
      })
      .catch((err: Error) => setError(err.message));
  }, [clientId, submissionId]);

  return (
    <section className="card space-y-3 p-4">
      <h2 className="display text-2xl">Check-Ins</h2>
      {error && <p className="text-sm text-[#9b2c2c]">{error}</p>}
      {rows.length === 0 && <p className="text-sm text-muted">No check-in forms submitted yet.</p>}
      {rows.map((row) => (
        <button
          key={row.id}
          className="block w-full rounded-2xl bg-cream px-3 py-3 text-left"
          type="button"
          onClick={() => setOpen(row)}
        >
          <p className="font-bold">{row.title || "Accountability Check-In"}</p>
          <p className="text-sm text-muted">
            {formatStudioDate(row.scheduled_on)} · Energy {row.energy} · Sleep {row.sleep_quality} · Stress {row.stress_level}
          </p>
          {row.wins && <p className="mt-1 text-sm">{row.wins}</p>}
        </button>
      ))}
      {open && (
        <CheckInFormModal
          clientId={clientId}
          scheduledOn={open.scheduled_on}
          submission={open}
          readOnly
          onClose={() => setOpen(null)}
        />
      )}
    </section>
  );
}
