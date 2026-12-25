"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";

type Milestones = {
  completed_count: number;
  unlocked: number[];
  next_milestone: number;
};

export function WorkoutMilestones({ clientId }: { clientId: string }) {
  const [data, setData] = useState<Milestones | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    void api<Milestones>(`/api/workout-milestones?clientId=${clientId}`)
      .then(setData)
      .catch((err: Error) => setError(err.message));
  }, [clientId]);

  if (error) return <p className="text-sm text-[#9b2c2c]">{error}</p>;
  if (!data) return null;

  return (
    <section className="card space-y-3 p-4">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Workout milestones</p>
        <h2 className="display text-3xl">{data.completed_count} workouts complete</h2>
        <p className="text-sm text-muted">
          {data.completed_count} / {data.next_milestone} workouts to next milestone
        </p>
      </div>
      {data.unlocked.length ? (
        <div className="flex flex-wrap gap-2">
          {data.unlocked.map((mark) => (
            <span key={mark} className="rounded-full bg-charcoal px-3 py-2 text-sm font-bold text-white">
              {mark} Workouts Complete!
            </span>
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted">Finish 25 workouts to unlock the first milestone.</p>
      )}
    </section>
  );
}
