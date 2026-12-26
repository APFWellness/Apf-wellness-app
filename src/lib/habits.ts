import { studioWeekday } from "@/lib/dates";

export type HabitSchedule = {
  starts_on?: string | null;
  ends_on?: string | null;
  repeat_mode?: string | null;
  weekdays?: number[] | null;
  interval_days?: number | null;
};

function dateOnly(value: unknown) {
  return String(value ?? "").slice(0, 10);
}

function dayDiff(from: string, to: string) {
  const start = Date.parse(`${from}T12:00:00Z`);
  const end = Date.parse(`${to}T12:00:00Z`);
  return Math.round((end - start) / 86400000);
}

export function habitOccursOn(habit: HabitSchedule, date: string) {
  const mode = habit.repeat_mode || "";
  if (!mode) return true;
  const start = habit.starts_on ? dateOnly(habit.starts_on) : "";
  const end = habit.ends_on ? dateOnly(habit.ends_on) : "";
  if (start && date < start) return false;
  if (end && date > end) return false;
  if (mode === "once") return Boolean(start) && date === start;
  if (mode === "daily") return true;
  if (mode === "weekdays") {
    const days = Array.isArray(habit.weekdays) ? habit.weekdays.map(Number) : [];
    return days.includes(studioWeekday(date));
  }
  if (mode === "interval") {
    if (!start) return false;
    const every = Number(habit.interval_days) || 1;
    const diff = dayDiff(start, date);
    return diff >= 0 && diff % every === 0;
  }
  return true;
}

export function repeatLabel(habit: HabitSchedule) {
  const mode = habit.repeat_mode || "daily";
  if (!habit.repeat_mode) return "Daily";
  if (mode === "once") return "Single day";
  if (mode === "daily") return "Daily";
  if (mode === "interval") return `Every ${Number(habit.interval_days) || 1} days`;
  if (mode === "weekdays") {
    const labels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    const days = Array.isArray(habit.weekdays) ? habit.weekdays.map(Number) : [];
    return days.map((day) => labels[day - 1]).filter(Boolean).join(", ") || "Selected days";
  }
  return "Daily";
}
