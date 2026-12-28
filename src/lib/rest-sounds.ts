export const REST_TIMER_SOUNDS = [
  { id: "get-back-to-work", label: "Get back to work", kind: "voice", src: "/sounds/amy-get-back-to-work.mp3" },
  { id: "get-off-your-butt", label: "Get off your butt", kind: "voice", src: "/sounds/amy-get-off-your-butt.mp3" },
  { id: "rest-is-over", label: "Rest is over", kind: "voice", src: "/sounds/rest-is-over.mp3" },
  { id: "chime", label: "Soft chime", kind: "tone" },
  { id: "bell", label: "Studio bell", kind: "tone" },
  { id: "double", label: "Double tone", kind: "tone" },
  { id: "pulse", label: "Low pulse", kind: "tone" },
  { id: "silent", label: "Silent", kind: "silent" },
] as const;

export type RestTimerSound = (typeof REST_TIMER_SOUNDS)[number]["id"];

export function normalizeRestTimerSound(value: unknown): RestTimerSound {
  const id = String(value ?? "");
  return REST_TIMER_SOUNDS.some((sound) => sound.id === id) ? (id as RestTimerSound) : "chime";
}

export function restTimerSoundMeta(value: unknown) {
  const id = normalizeRestTimerSound(value);
  return REST_TIMER_SOUNDS.find((sound) => sound.id === id) ?? REST_TIMER_SOUNDS.find((sound) => sound.id === "chime")!;
}
