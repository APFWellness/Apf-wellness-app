import { deviceNotificationsReady } from "@/components/notification-toggle";

export async function showDeviceNotification(
  title: string,
  options: NotificationOptions & { renotify?: boolean },
  onClick?: () => void,
) {
  if (typeof window === "undefined" || !deviceNotificationsReady()) return false;

  try {
    if ("serviceWorker" in navigator) {
      const registration = await Promise.race([
        navigator.serviceWorker.ready,
        new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 2500)),
      ]);
      if (registration?.showNotification) {
        await registration.showNotification(title, options);
        return true;
      }
    }
  } catch {
    // Android Chrome rejects the page constructor; try it only as a fallback.
  }

  try {
    const note = new Notification(title, options);
    note.onclick = () => {
      window.focus();
      onClick?.();
      note.close();
    };
    return true;
  } catch {
    return false;
  }
}
