export const REST_TIMER_SOUNDS = [
  { id: "chime", label: "Soft chime" },
  { id: "bell", label: "Studio bell" },
  { id: "double", label: "Double tone" },
  { id: "pulse", label: "Low pulse" },
  { id: "silent", label: "Silent" },
] as const;

export type RestTimerSound = (typeof REST_TIMER_SOUNDS)[number]["id"];

export function normalizeRestTimerSound(value: unknown): RestTimerSound {
  const id = String(value ?? "");
  return REST_TIMER_SOUNDS.some((sound) => sound.id === id) ? (id as RestTimerSound) : "chime";
}
