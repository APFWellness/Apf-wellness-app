"use client";

const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export type CheckInDeleteTarget = {
  series_id: string;
  original_on: string;
  scheduled_on: string;
  title: string;
  client_name?: string;
  repeat_mode?: string;
  future_count?: number;
};

export function CheckInDeleteDialog({
  target,
  busy,
  error,
  onDeleteOne,
  onDeleteFuture,
  onCancel,
}: {
  target: CheckInDeleteTarget;
  busy: boolean;
  error: string;
  onDeleteOne: () => void;
  onDeleteFuture: () => void;
  onCancel: () => void;
}) {
  const repeating = Boolean(target.repeat_mode && target.repeat_mode !== "once");
  const weekday = WEEKDAYS[(new Date(`${target.original_on}T12:00:00Z`).getUTCDay() + 6) % 7];
  const futureCount = Number(target.future_count) || 0;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#111111]/45 p-4 sm:items-center" onClick={onCancel}>
      <div
        className="w-full max-w-md space-y-4 rounded-[24px] border border-[#111111]/10 bg-[#F6F2EC] p-5"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-labelledby="delete-check-in-title"
      >
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#6b645c]">Check-in</p>
          <h2 id="delete-check-in-title" className="celebration-serif mt-1 text-3xl text-[#111111]">
            Delete this check-in?
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#6b645c]">
            {target.client_name ? `${target.client_name} · ` : ""}
            {target.title} on {target.scheduled_on}.
            {repeating
              ? ` This is a repeating ${weekday} check-in${futureCount ? `, with ${futureCount} later ${weekday} occurrence${futureCount === 1 ? "" : "s"}` : ""}.`
              : " This removes only this scheduled date."}
          </p>
        </div>
        {error ? <p className="text-sm font-bold text-[#7a3030]">{error}</p> : null}
        <button className="btn btn-primary w-full" type="button" disabled={busy} onClick={onDeleteOne}>
          Delete this check-in only
        </button>
        {repeating ? (
          <button className="btn btn-blush w-full" type="button" disabled={busy} onClick={onDeleteFuture}>
            Delete this & future repeat check-ins
          </button>
        ) : null}
        <button className="btn btn-ghost w-full" type="button" disabled={busy} onClick={onCancel}>
          Cancel
        </button>
      </div>
    </div>
  );
}
