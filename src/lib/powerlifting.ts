import { KG_TO_LB } from "@/lib/lift-weight";

export type MainLift = "squat" | "bench" | "deadlift";

export function roundLoadableLb(pounds: number) {
  return Math.max(45, Math.round(pounds / 5) * 5);
}

export function roundLoadableKg(kg: number) {
  return Math.max(20, Math.round(kg / 2.5) * 2.5);
}

export function bothUnits(pounds: number) {
  const lb = roundLoadableLb(pounds);
  const kg = roundLoadableKg(lb / KG_TO_LB);
  return { lb, kg, label: `${lb} lb · ${kg} kg` };
}

export function epleyOneRm(weightLb: number, reps: number) {
  if (!(weightLb > 0) || !(reps >= 1) || reps > 12) return null;
  if (reps === 1) return weightLb;
  return weightLb * (1 + reps / 30);
}

export function percentFromLoad(targetLoad: unknown) {
  const match = String(targetLoad ?? "").match(/(\d+(?:\.\d+)?)\s*%/);
  if (!match) return null;
  const value = Number(match[1]);
  return Number.isFinite(value) ? value : null;
}

export function workingWeight(oneRmLb: number, percent: number) {
  return bothUnits(oneRmLb * (percent / 100));
}

export function warmupSets(workingLb: number) {
  const steps = [
    { percent: 40, reps: 5 },
    { percent: 55, reps: 3 },
    { percent: 70, reps: 2 },
    { percent: 80, reps: 1 },
  ];
  return steps
    .map((step) => ({ ...step, weight: bothUnits(workingLb * (step.percent / 100)) }))
    .filter((step) => step.weight.lb < roundLoadableLb(workingLb));
}

export function competitionPlan(oneRmLb: number) {
  const attempts = [
    { label: "1st attempt", percent: 90 },
    { label: "2nd attempt", percent: 97 },
    { label: "3rd attempt", percent: 102 },
  ];
  const opener = oneRmLb * 0.9;
  return {
    warmups: warmupSets(opener),
    attempts: attempts.map((attempt) => ({
      ...attempt,
      weight: bothUnits(oneRmLb * (attempt.percent / 100)),
    })),
  };
}

export function liftFromName(name: string): MainLift | null {
  const text = name.toLowerCase();
  if (text.includes("squat") && !text.includes("split") && !text.includes("goblet")) return "squat";
  if (text.includes("bench")) return "bench";
  if (text.includes("deadlift") && !text.includes("romanian") && !text.includes("straight")) return "deadlift";
  return null;
}
