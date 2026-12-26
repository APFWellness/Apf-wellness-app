"use client";

import { useState } from "react";
import { APF_FOOD_SECTIONS } from "@/lib/apf-food-list";

export function ApfFoodListButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className="btn btn-ghost w-full" type="button" onClick={() => setOpen(true)}>
        APF Food List
      </button>
      {open && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/40 p-4 sm:items-center">
          <div className="card max-h-[90dvh] w-full max-w-lg overflow-y-auto p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">APF Wellness</p>
                <h2 className="display text-3xl">Clean Food List</h2>
              </div>
              <button className="btn btn-ghost" type="button" onClick={() => setOpen(false)}>
                Close
              </button>
            </div>
            <div className="mt-4 space-y-4">
              {APF_FOOD_SECTIONS.map((section) => (
                <section key={section.title} className="rounded-2xl bg-cream p-3">
                  <h3 className="font-bold">{section.title}</h3>
                  <ul className="mt-2 space-y-1 text-sm">
                    {section.items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
