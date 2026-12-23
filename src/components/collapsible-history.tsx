"use client";

import { useState, type ReactNode } from "react";

export function CollapsibleHistory({
  title = "History",
  count,
  children,
}: {
  title?: string;
  count: number;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const entryLabel = count === 1 ? "1 entry" : `${count} entries`;

  return (
    <div className="space-y-2">
      <button
        className="tap flex w-full items-center justify-between gap-3 rounded-2xl border border-[#e7e0d6] bg-cream px-4 py-3 text-left"
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <span>
          <span className="block text-xs font-bold uppercase tracking-[0.16em] text-muted">{title}</span>
          <span className="display text-2xl">
            History · {entryLabel}
          </span>
        </span>
        <span className="flex items-center gap-2 text-sm font-bold">
          {open ? "Hide history" : "Show history"}
          <span aria-hidden="true" className="text-lg leading-none">{open ? "▴" : "▾"}</span>
        </span>
      </button>
      {open ? <div className="space-y-2">{children}</div> : null}
    </div>
  );
}
