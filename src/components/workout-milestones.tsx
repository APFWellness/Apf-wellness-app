"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { MilestoneMedallion } from "@/components/workout-celebration";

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
    <section className="rounded-[24px] border border-[#111111]/10 bg-[#F6F2EC] p-4">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#6b645c]">Workout milestones</p>
        <h2 className="celebration-serif mt-1 text-3xl text-[#111111]">{data.completed_count} workouts complete</h2>
        <p className="text-sm text-[#6b645c]">
          {data.completed_count} / {data.next_milestone} workouts to next milestone
        </p>
      </div>
      {data.unlocked.length ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {data.unlocked.map((mark) => (
            <span key={mark} className="inline-flex items-center gap-2 rounded-full border border-[#111111]/15 bg-white py-1 pl-1 pr-3 text-sm text-[#111111]">
              <MilestoneMedallion mark={mark} size={32} />
              <span className="celebration-serif tracking-[0.04em]">{mark} Workouts Complete!</span>
            </span>
          ))}
        </div>
      ) : (
        <p className="mt-3 text-sm text-[#6b645c]">Finish 25 workouts to unlock the first milestone.</p>
      )}
    </section>
  );
}
