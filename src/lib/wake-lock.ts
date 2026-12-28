type ScreenWakeLock = {
  request: (type: "screen") => Promise<WakeLockSentinel>;
};

let sentinel: WakeLockSentinel | null = null;
let wanted = false;

function wakeLockApi(): ScreenWakeLock | null {
  if (typeof navigator === "undefined" || !("wakeLock" in navigator)) return null;
  return (navigator as Navigator & { wakeLock: ScreenWakeLock }).wakeLock;
}

export function wakeLockSupported() {
  return Boolean(wakeLockApi());
}

export async function requestScreenWakeLock() {
  wanted = true;
  const api = wakeLockApi();
  if (!api || document.visibilityState !== "visible") return false;
  if (sentinel && !sentinel.released) return true;
  try {
    const next = await api.request("screen");
    if (!wanted) {
      await next.release().catch(() => undefined);
      return false;
    }
    sentinel = next;
    next.addEventListener("release", () => {
      if (sentinel === next) sentinel = null;
    });
    return true;
  } catch {
    sentinel = null;
    return false;
  }
}

export async function releaseScreenWakeLock() {
  wanted = false;
  const current = sentinel;
  sentinel = null;
  if (!current || current.released) return;
  try {
    await current.release();
  } catch {
    // The browser may already have released the lock.
  }
}

export function screenWakeLockHeld() {
  return Boolean(sentinel && !sentinel.released);
}
