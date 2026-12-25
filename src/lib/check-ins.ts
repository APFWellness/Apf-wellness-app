import { addDays, studioWeekday } from "@/lib/dates";

export type CheckInSeries = {
  id: string;
  client_id?: string;
  title: string;
  instructions: string;
  starts_on: string;
  ends_on?: string | null;
  occurrence_count?: number | null;
  repeat_mode: string;
  weekdays?: number[] | null;
  interval_days?: number | null;
};

export type CheckInException = {
  series_id: string;
  original_on: string;
  scheduled_on: string | null;
};

export type CheckInFutureCut = {
  series_id: string;
  weekday: number | null;
  cut_on: string;
};

function dateOnly(value: unknown) {
  return String(value ?? "").slice(0, 10);
}

function dayDiff(from: string, to: string) {
  return Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 86400000);
}

function daysInMonth(iso: string) {
  const year = Number(iso.slice(0, 4));
  const month = Number(iso.slice(5, 7));
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function baseOccurs(series: CheckInSeries, date: string) {
  const start = dateOnly(series.starts_on);
  const end = series.ends_on ? dateOnly(series.ends_on) : "";
  if (date < start) return false;
  if (end && date > end) return false;
  const mode = series.repeat_mode || "once";
  if (mode === "once") return date === start;
  if (mode === "weekly") {
    const days = Array.isArray(series.weekdays) && series.weekdays.length ? series.weekdays.map(Number) : [studioWeekday(start)];
    return days.includes(studioWeekday(date));
  }
  if (mode === "biweekly") {
    const days = Array.isArray(series.weekdays) && series.weekdays.length ? series.weekdays.map(Number) : [studioWeekday(start)];
    if (!days.includes(studioWeekday(date))) return false;
    const weeks = Math.floor(dayDiff(start, date) / 7);
    return weeks >= 0 && weeks % 2 === 0;
  }
  if (mode === "monthly") {
    const target = Math.min(Number(start.slice(8)), daysInMonth(date));
    return Number(date.slice(8)) === target;
  }
  if (mode === "interval") {
    const every = Math.max(1, Number(series.interval_days) || 1);
    const diff = dayDiff(start, date);
    return diff >= 0 && diff % every === 0;
  }
  return false;
}

function withinCount(series: CheckInSeries, date: string) {
  const limit = Number(series.occurrence_count) || 0;
  if (!limit) return true;
  let seen = 0;
  for (let cursor = dateOnly(series.starts_on); cursor <= date; cursor = addDays(cursor, 1)) {
    if (!baseOccurs(series, cursor)) continue;
    seen += 1;
    if (cursor === date) return seen <= limit;
    if (seen >= limit) return false;
  }
  return false;
}

export function checkInOccursOn(series: CheckInSeries, date: string) {
  return baseOccurs(series, date) && withinCount(series, date);
}

export function checkInCutApplies(cuts: CheckInFutureCut[], seriesId: string, date: string) {
  const weekday = studioWeekday(date);
  return cuts.some((cut) => {
    if (cut.series_id !== seriesId || date < dateOnly(cut.cut_on)) return false;
    return cut.weekday == null || Number(cut.weekday) === weekday;
  });
}

export function checkInInstancesOn(
  seriesList: CheckInSeries[],
  exceptions: CheckInException[],
  date: string,
  cuts: CheckInFutureCut[] = [],
) {
  const instances: { series: CheckInSeries; original_on: string; scheduled_on: string }[] = [];
  for (const series of seriesList) {
    const movedAway = exceptions.find(
      (row) => row.series_id === series.id && dateOnly(row.original_on) === date,
    );
    if (!movedAway && checkInOccursOn(series, date) && !checkInCutApplies(cuts, series.id, date)) {
      instances.push({ series, original_on: date, scheduled_on: date });
    }
    for (const row of exceptions) {
      if (row.series_id !== series.id || !row.scheduled_on) continue;
      if (dateOnly(row.scheduled_on) === date && dateOnly(row.original_on) !== date) {
        if (checkInCutApplies(cuts, series.id, dateOnly(row.original_on))) continue;
        instances.push({ series, original_on: dateOnly(row.original_on), scheduled_on: date });
      }
    }
  }
  return instances;
}

export function futureCheckInCount(
  series: CheckInSeries,
  exceptions: CheckInException[],
  cuts: CheckInFutureCut[],
  fromDate: string,
  weekdayOnly: boolean,
) {
  const weekday = studioWeekday(fromDate);
  const end = series.ends_on ? dateOnly(series.ends_on) : addDays(fromDate, 366);
  let count = 0;
  for (let cursor = addDays(fromDate, 1); cursor <= end; cursor = addDays(cursor, 1)) {
    if (weekdayOnly && studioWeekday(cursor) !== weekday) continue;
    const instances = checkInInstancesOn([series], exceptions, cursor, cuts);
    if (instances.some((instance) => instance.series.id === series.id)) count += 1;
  }
  return count;
}

export function checkInRepeatLabel(series: CheckInSeries) {
  if (series.repeat_mode === "once") return "One-time";
  if (series.repeat_mode === "weekly") {
    const labels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    const days = Array.isArray(series.weekdays) ? series.weekdays.map(Number) : [];
    return `Weekly · ${days.map((day) => labels[day - 1]).filter(Boolean).join(", ") || "selected days"}`;
  }
  if (series.repeat_mode === "biweekly") return "Every 2 weeks";
  if (series.repeat_mode === "monthly") return "Monthly";
  if (series.repeat_mode === "interval") return `Every ${Number(series.interval_days) || 1} days`;
  return "Scheduled";
}
