"use client";

import { createPortal } from "react-dom";
import { ExerciseHistory } from "@/components/exercise-history";

export function ExerciseHistorySheet({
  clientId,
  exerciseId,
  name,
  onClose,
}: {
  clientId: string;
  exerciseId?: string;
  name: string;
  onClose: () => void;
}) {
  return createPortal(
    <div className="fixed inset-0 z-[70] bg-black/45" onClick={onClose}>
      <div
        className="fixed inset-x-0 bottom-0 z-[71] flex h-[72vh] flex-col rounded-t-3xl bg-white px-4 pb-6 pt-4 shadow-[0_-12px_40px_rgba(17,17,17,0.18)]"
        role="dialog"
        aria-modal="true"
        aria-label={`${name} history`}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-3 space-y-2">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted">History</p>
          <h2 className="display text-2xl leading-tight">{name}</h2>
          <button className="btn btn-ghost w-full" type="button" onClick={onClose}>
            Close
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          <ExerciseHistory clientId={clientId} exerciseId={exerciseId} name={name} />
        </div>
      </div>
    </div>,
    document.body,
  );
}
