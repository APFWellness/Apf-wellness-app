"use client";

import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { MacroGoalFields, MacroGoalModeToggle, macroDaysReady, type MacroGoalMode, type MacroGoalValues } from "@/components/macro-goal-fields";

const DAY_PILLS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export type MacroDayTarget = MacroGoalValues & {
  weekday: number;
  day_type: string;
};

type DailyTarget = MacroGoalValues & {
  id: string;
  weekdays: number[];
};

function emptyMacros(): MacroGoalValues {
  return {
    calorie_target: 1800,
    protein_target: 130,
    carb_target: 160,
    fat_target: 55,
    fiber_target: 25,
  };
}

function macrosFrom(day: MacroGoalValues): MacroGoalValues {
  return {
    calorie_target: Number(day.calorie_target) || 0,
    protein_target: Number(day.protein_target) || 0,
    carb_target: Number(day.carb_target) || 0,
    fat_target: Number(day.fat_target) || 0,
    fiber_target: Number(day.fiber_target ?? 25),
  };
}

function macroKey(day: MacroGoalValues) {
  const macros = macrosFrom(day);
  return [macros.calorie_target, macros.protein_target, macros.carb_target, macros.fat_target, macros.fiber_target].join("|");
}

function normalizeDays(rows: MacroDayTarget[]) {
  return Array.from({ length: 7 }, (_, index) => {
    const weekday = index + 1;
    const row = rows.find((item) => Number(item.weekday) === weekday);
    return {
      weekday,
      day_type: row?.day_type || "Custom",
      ...macrosFrom(row ?? emptyMacros()),
    };
  });
}

function reconstruct(days: MacroDayTarget[], storedBase?: MacroGoalValues | null) {
  if (storedBase) {
    const base = macrosFrom(storedBase);
    const groups = new Map<string, { macros: MacroGoalValues; weekdays: number[] }>();
    for (const day of days) {
      if (macroKey(day) === macroKey(base)) continue;
      const key = macroKey(day);
      const group = groups.get(key) ?? { macros: macrosFrom(day), weekdays: [] };
      group.weekdays.push(day.weekday);
      groups.set(key, group);
    }
    const targets = [...groups.values()]
      .sort((left, right) => left.weekdays[0] - right.weekdays[0])
      .map((group, index) => ({
        id: `saved-${index + 1}`,
        weekdays: group.weekdays,
        ...group.macros,
      }));
    return { base, targets, cycling: targets.length > 0 };
  }
  const groups = new Map<string, { macros: MacroGoalValues; weekdays: number[] }>();
  for (const day of days) {
    const key = macroKey(day);
    const group = groups.get(key) ?? { macros: macrosFrom(day), weekdays: [] };
    group.weekdays.push(day.weekday);
    groups.set(key, group);
  }
  const ranked = [...groups.values()].sort((left, right) => {
    if (right.weekdays.length !== left.weekdays.length) return right.weekdays.length - left.weekdays.length;
    return left.weekdays[0] - right.weekdays[0];
  });
  const baseGroup = ranked[0] ?? { macros: emptyMacros(), weekdays: [1, 2, 3, 4, 5, 6, 7] };
  const targets = ranked.slice(1).map((group, index) => ({
    id: `saved-${index + 1}`,
    weekdays: group.weekdays,
    ...group.macros,
  }));
  return { base: baseGroup.macros, targets, cycling: targets.length > 0 };
}

function dayList(weekdays: number[]) {
  if (!weekdays.length) return "No days selected";
  return weekdays.map((weekday) => DAY_PILLS[weekday - 1]).join(", ");
}

export function MacroWeekEditor({
  clientId,
  saveLabel,
  canSave = true,
  onSaved,
  onDaysChange,
}: {
  clientId: string;
  saveLabel: string;
  canSave?: boolean;
  onSaved: () => void;
  onDaysChange?: (days: MacroDayTarget[]) => void;
}) {
  const [ready, setReady] = useState(false);
  const [base, setBase] = useState<MacroGoalValues>(emptyMacros());
  const [targets, setTargets] = useState<DailyTarget[]>([]);
  const [cycling, setCycling] = useState(false);
  const [goalMode, setGoalMode] = useState<MacroGoalMode>("grams");
  const [changeNote, setChangeNote] = useState("");
  const [sodium, setSodium] = useState("2300");
  const [message, setMessage] = useState("");
  const [revision, setRevision] = useState(0);

  const assigned = useMemo(() => {
    const map = new Map<number, string>();
    for (const target of targets) {
      for (const weekday of target.weekdays) map.set(weekday, target.id);
    }
    return map;
  }, [targets]);

  const defaultDays = useMemo(
    () => [1, 2, 3, 4, 5, 6, 7].filter((weekday) => !assigned.has(weekday)),
    [assigned],
  );

  const payloadDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, index) => {
      const weekday = index + 1;
      const target = cycling ? targets.find((item) => item.weekdays.includes(weekday)) : null;
      return {
        weekday,
        day_type: "Custom",
        ...macrosFrom(target ?? base),
      };
    });
  }, [base, cycling, targets]);

  useEffect(() => {
    onDaysChange?.(payloadDays);
  }, [onDaysChange, payloadDays]);

  useEffect(() => {
    void Promise.all([
      api<MacroDayTarget[]>(`/api/day-targets?clientId=${clientId}`),
      api<{ client: { sodium_limit_mg?: number; default_macros_json?: MacroGoalValues | string | null } }>(`/api/nutrition?clientId=${clientId}`),
    ]).then(([rows, diary]) => {
      const stored = diary.client.default_macros_json;
      const parsed = typeof stored === "string" ? (JSON.parse(stored) as MacroGoalValues) : stored;
      const next = reconstruct(normalizeDays(rows), parsed ?? null);
      setBase(next.base);
      setTargets(next.targets);
      setCycling(next.cycling);
      setSodium(String(diary.client.sodium_limit_mg ?? 2300));
      setRevision((value) => value + 1);
      setReady(true);
    });
  }, [clientId]);

  function openCycle() {
    setCycling(true);
  }

  function useSameEveryDay() {
    setTargets([]);
    setCycling(false);
    setRevision((value) => value + 1);
  }

  function addDailyTarget() {
    setCycling(true);
    setTargets((current) => [
      ...current,
      { id: `target-${Date.now()}-${current.length}`, weekdays: [], ...macrosFrom(base) },
    ]);
    setRevision((value) => value + 1);
  }

  function removeDailyTarget(id: string) {
    setTargets((current) => current.filter((target) => target.id !== id));
  }

  function toggleDay(id: string, weekday: number) {
    setTargets((current) =>
      current.map((target) => {
        if (target.id === id) {
          const hasDay = target.weekdays.includes(weekday);
          return {
            ...target,
            weekdays: hasDay ? target.weekdays.filter((day) => day !== weekday) : [...target.weekdays, weekday].sort((a, b) => a - b),
          };
        }
        return { ...target, weekdays: target.weekdays.filter((day) => day !== weekday) };
      }),
    );
  }

  function updateTarget(id: string, patch: Partial<MacroGoalValues>) {
    setTargets((current) => current.map((target) => (target.id === id ? { ...target, ...patch } : target)));
  }

  async function save() {
    setMessage("");
    const activeTargets = cycling ? targets.filter((target) => target.weekdays.length > 0) : [];
    const valuesToCheck = [base, ...activeTargets];
    if (!macroDaysReady(valuesToCheck, goalMode)) {
      setMessage("Balance each target to 100% before saving.");
      return;
    }
    try {
      const saved = await api<MacroDayTarget[]>("/api/day-targets", {
        method: "POST",
        body: JSON.stringify({
          client_id: clientId,
          days: payloadDays,
          default_macros: macrosFrom(base),
          note: changeNote,
          sodium_limit_mg: Number(sodium) || 2300,
          same_every_day: activeTargets.length === 0,
        }),
      });
      const next = reconstruct(normalizeDays(saved), base);
      setBase(next.base);
      setTargets(next.targets);
      setCycling(next.cycling);
      setChangeNote("");
      setRevision((value) => value + 1);
      setMessage("Macros saved.");
      onSaved();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Could not save macros");
    }
  }

  if (!ready) return <p className="text-sm text-muted">Loading macro targets…</p>;

  return (
    <div className="space-y-3">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#6b645c]">Macro targets</p>
        <h2 className="display text-2xl">Default macros</h2>
        <p className="mt-1 text-sm text-muted">
          These macros apply to every day that is not assigned to a custom daily target.
        </p>
      </div>
      <MacroGoalModeToggle mode={goalMode} onChange={setGoalMode} />
      <div className="rounded-2xl border border-[#111111]/10 bg-[#F6F2EC] p-3">
        <MacroGoalFields
          key={`base-${revision}-${goalMode}`}
          mode={goalMode}
          values={base}
          onChange={(patch) => setBase((current) => ({ ...current, ...patch }))}
        />
        <label className="mt-2 block text-xs font-bold text-muted">
          Sodium (mg)
          <input className="field mt-1" type="number" aria-label="Sodium" value={sodium} onChange={(e) => setSodium(e.target.value)} />
        </label>
        {cycling ? (
          <p className="mt-2 text-sm text-[#6b645c]">Default macros: {dayList(defaultDays)}</p>
        ) : (
          <p className="mt-2 text-sm text-[#6b645c]">Default macros: Mon–Sun</p>
        )}
      </div>

      {!cycling ? (
        <button className="btn btn-blush" type="button" onClick={openCycle}>
          Cycle macros
        </button>
      ) : (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="display text-2xl">Cycle macros</h3>
            <button className="btn btn-ghost" type="button" onClick={useSameEveryDay}>
              Use same macros every day
            </button>
          </div>
          {targets.map((target, index) => (
            <article key={target.id} className="space-y-3 rounded-2xl border border-[#111111]/10 bg-white p-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-bold">Daily target {index + 1}</p>
                  <p className="text-sm text-[#6b645c]">{dayList(target.weekdays)}</p>
                </div>
                <button className="btn btn-ghost" type="button" onClick={() => removeDailyTarget(target.id)}>
                  Remove
                </button>
              </div>
              <div className="flex flex-wrap gap-2" role="group" aria-label={`Daily target ${index + 1} days`}>
                {DAY_PILLS.map((label, dayIndex) => {
                  const weekday = dayIndex + 1;
                  const selected = target.weekdays.includes(weekday);
                  return (
                    <button
                      key={label}
                      className={`btn ${selected ? "btn-primary" : "btn-ghost"}`}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleDay(target.id, weekday)}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
              <MacroGoalFields
                key={`${target.id}-${revision}-${goalMode}`}
                mode={goalMode}
                values={target}
                labelPrefix={`Daily target ${index + 1} `}
                onChange={(patch) => updateTarget(target.id, patch)}
              />
            </article>
          ))}
          <button className="btn btn-blush w-full" type="button" onClick={addDailyTarget}>
            Add daily target
          </button>
        </section>
      )}

      {canSave ? (
        <>
          <label className="grid gap-1 text-sm font-bold">
            Change note
            <textarea
              className="field min-h-20"
              value={changeNote}
              onChange={(e) => setChangeNote(e.target.value)}
              placeholder="Why are we adjusting macros? e.g. +15g carbs for strength build"
            />
          </label>
          <button className="btn btn-primary w-full" type="button" onClick={() => void save()}>
            {saveLabel}
          </button>
        </>
      ) : null}
      {message ? <p className="text-sm text-muted">{message}</p> : null}
    </div>
  );
}
