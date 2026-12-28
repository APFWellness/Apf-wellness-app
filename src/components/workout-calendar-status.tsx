"use client";

export type WorkoutCalendarTone = "completed" | "missed" | "scheduled";

export function workoutCalendarTone(status: string | undefined, date: string, today: string): WorkoutCalendarTone {
  if (status === "completed") return "completed";
  if (date < today) return "missed";
  return "scheduled";
}

export function workoutCalendarLabel(tone: WorkoutCalendarTone) {
  if (tone === "completed") return "Completed";
  if (tone === "missed") return "Not done";
  return "Scheduled";
}

export function workoutCalendarClass(tone: WorkoutCalendarTone) {
  if (tone === "completed") return "border-[#7d9a86] bg-[#e7f0ea] text-[#1f4d38]";
  if (tone === "missed") return "border-[#c98989] bg-[#f8ecec] text-[#7a3030]";
  return "border-[#e7e0d6] bg-white text-[#111111]";
}

export function WorkoutStatusBadge({ tone }: { tone: WorkoutCalendarTone }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] ${workoutCalendarClass(tone)}`}>
      {tone === "completed" ? <CheckMark /> : null}
      {workoutCalendarLabel(tone)}
    </span>
  );
}

export function WorkoutCalendarLegend() {
  return (
    <div className="flex flex-wrap gap-2 text-[11px] font-bold uppercase tracking-[0.12em] text-[#6b645c]">
      <WorkoutStatusBadge tone="completed" />
      <WorkoutStatusBadge tone="missed" />
      <WorkoutStatusBadge tone="scheduled" />
    </div>
  );
}

function CheckMark() {
  return (
    <svg width="10" height="10" viewBox="0 0 12 12" aria-hidden="true">
      <path d="M2.2 6.2 4.7 8.6 9.8 3.2" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
