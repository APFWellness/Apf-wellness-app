import { showDeviceNotification } from "@/lib/device-notification";
import { playRestChime, vibrateRestComplete } from "@/lib/rest-audio";
import { restTimerSoundMeta } from "@/lib/rest-sounds";

async function showRestNotification(title: string, body: string, silent: boolean) {
  return showDeviceNotification(title, {
    body,
    tag: "apf-rest-complete",
    renotify: true,
    silent,
    data: { url: "/client/workout" },
  });
}

export async function alertRestComplete(sound: unknown) {
  const meta = restTimerSoundMeta(sound);
  if (meta.kind === "silent") return;
  vibrateRestComplete();
  let played = false;
  try {
    played = await playRestChime(sound);
  } catch {
    played = false;
  }
  if (!played) {
    try {
      played = await playRestChime("chime");
    } catch {
      played = false;
    }
  }
  const hidden = typeof document !== "undefined" && document.visibilityState !== "visible";
  if (!hidden && played) return;
  const title = meta.kind === "voice" ? meta.label : "Rest complete";
  const body = meta.kind === "voice" ? meta.label : `${meta.label}. Get back to work.`;
  await showRestNotification(title, body, played);
}
