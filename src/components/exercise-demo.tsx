"use client";

import { useState } from "react";
import { demoVideo } from "@/lib/video";

export function ExerciseDemo({
  name,
  videoUrl,
  mediaId,
  trainer,
  onAdd,
  initiallyOpen = false,
  layout = "bar",
  cues,
}: {
  name: string;
  videoUrl: string | null;
  mediaId: string | null;
  trainer?: boolean;
  onAdd?: () => void;
  initiallyOpen?: boolean;
  layout?: "bar" | "thumb";
  cues?: string;
}) {
  const [open, setOpen] = useState(initiallyOpen);
  const demo = demoVideo(videoUrl, mediaId);
  const directions = cues?.trim() ?? "";

  if (layout === "thumb") {
    if (demo.kind === "none" && !directions) return null;
    return (
      <>
        <button
          className="tap relative h-14 w-[4.5rem] shrink-0 overflow-hidden rounded-2xl bg-charcoal text-white"
          type="button"
          aria-expanded={open}
          aria-label={open ? `Hide ${name} video and directions` : `Show ${name} video and directions`}
          onClick={() => setOpen((value) => !value)}
        >
          {demo.thumb ? (
            <img src={demo.thumb} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
          ) : (
            <span className="flex h-full items-center justify-center text-[10px] font-bold uppercase tracking-[0.12em] text-blush">
              {demo.kind === "none" ? "Info" : "Demo"}
            </span>
          )}
        </button>
        {open ? (
          <div className="basis-full space-y-2">
            {demo.kind !== "none" ? (
              <div className="overflow-hidden rounded-2xl bg-black">
                {demo.kind === "file" ? (
                  <video className="aspect-video w-full" controls playsInline preload="metadata" src={demo.src} />
                ) : (
                  <iframe
                    className="aspect-video w-full"
                    src={demo.src}
                    title={`${name} demo`}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    referrerPolicy="strict-origin-when-cross-origin"
                  />
                )}
              </div>
            ) : null}
            {directions ? <p className="rounded-2xl bg-cream p-3 text-sm">{directions}</p> : null}
          </div>
        ) : null}
      </>
    );
  }

  if (demo.kind === "none") {
    if (!trainer) return null;
    return (
      <div className="flex items-center justify-between gap-2 rounded-2xl bg-cream px-3 py-2 text-sm text-muted">
        <span>No demo video yet</span>
        {onAdd && (
          <button className="btn btn-ghost" type="button" onClick={onAdd}>
            Add video
          </button>
        )}
      </div>
    );
  }
  return (
    <div className="space-y-2">
      <button
        className="tap flex w-full items-center gap-3 overflow-hidden rounded-2xl bg-charcoal text-left text-white"
        type="button"
        onClick={() => setOpen((value) => !value)}
      >
        {demo.thumb ? (
          <img src={demo.thumb} alt="" loading="lazy" decoding="async" className="h-16 w-24 object-cover" />
        ) : (
          <span className="flex h-16 w-24 items-center justify-center bg-black text-xs uppercase tracking-[0.14em] text-blush">Demo</span>
        )}
        <span className="font-bold">{open ? "Hide demo" : "Watch Demo"}</span>
      </button>
      {open && (
        <div className="overflow-hidden rounded-2xl bg-black">
          {demo.kind === "file" ? (
            <video className="aspect-video w-full" controls playsInline preload="metadata" src={demo.src} />
          ) : (
            <iframe
              className="aspect-video w-full"
              src={demo.src}
              title={`${name} demo`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
            />
          )}
        </div>
      )}
    </div>
  );
}
