import { deviceNotificationsReady } from "@/components/notification-toggle";
import { playRestChime } from "@/lib/rest-audio";
import { restTimerSoundMeta } from "@/lib/rest-sounds";

async function showRestNotification(title: string, body: string, silent: boolean) {
  if (typeof window === "undefined" || !deviceNotificationsReady()) return false;
  const options: NotificationOptions & { renotify?: boolean } = {
    body,
    tag: "apf-rest-complete",
    renotify: true,
    silent,
  };
  try {
    const registration = await navigator.serviceWorker?.getRegistration();
    if (registration?.showNotification) {
      await registration.showNotification(title, options);
      return true;
    }
  } catch {
    // Fall through to the page Notification constructor.
  }
  try {
    const note = new Notification(title, options);
    note.onclick = () => {
      window.focus();
      note.close();
    };
    return true;
  } catch {
    return false;
  }
}

export async function alertRestComplete(sound: unknown) {
  const meta = restTimerSoundMeta(sound);
  if (meta.kind === "silent") return;
  const played = await playRestChime(sound);
  const hidden = typeof document !== "undefined" && document.visibilityState !== "visible";
  if (!hidden && played) return;
  const title = meta.kind === "voice" ? meta.label : "Rest complete";
  const body = meta.kind === "voice" ? meta.label : `${meta.label}. Get back to work.`;
  await showRestNotification(title, body, played);
}
