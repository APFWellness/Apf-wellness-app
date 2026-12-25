"use client";

import { useEffect, useState } from "react";

const STORAGE_KEY = "apf-notifications";
const CHANGE_EVENT = "apf-notifications-changed";

export function notificationsPreferred() {
  if (typeof window === "undefined") return true;
  // Notifications stay on unless the user explicitly chose Turn off notifications.
  return window.localStorage.getItem(STORAGE_KEY) !== "0";
}

export function deviceNotificationsReady() {
  return (
    notificationsPreferred() &&
    typeof window !== "undefined" &&
    "Notification" in window &&
    Notification.permission === "granted"
  );
}

export function notificationsEnabled() {
  return deviceNotificationsReady();
}

function announcePreference() {
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function setNotificationsPreferred(on: boolean) {
  window.localStorage.setItem(STORAGE_KEY, on ? "1" : "0");
  announcePreference();
}

export function NotificationPermissionPrompt() {
  const [needsAllow, setNeedsAllow] = useState(false);

  useEffect(() => {
    function refresh() {
      setNeedsAllow(
        notificationsPreferred() &&
          "Notification" in window &&
          Notification.permission === "denied",
      );
    }
    refresh();
    window.addEventListener(CHANGE_EVENT, refresh);

    async function ask() {
      if (!notificationsPreferred() || !("Notification" in window) || Notification.permission !== "default") return;
      try {
        await Notification.requestPermission();
      } catch {
        // The browser can refuse a prompt that is not tied to a tap.
      }
      refresh();
    }

    function onFirstGesture() {
      void ask();
    }
    window.addEventListener("pointerdown", onFirstGesture);
    window.addEventListener("keydown", onFirstGesture);
    return () => {
      window.removeEventListener(CHANGE_EVENT, refresh);
      window.removeEventListener("pointerdown", onFirstGesture);
      window.removeEventListener("keydown", onFirstGesture);
    };
  }, []);

  if (!needsAllow) return null;

  return (
    <div className="mx-auto mt-3 max-w-6xl px-4">
      <button
        className="btn btn-ghost w-full"
        type="button"
        onClick={() => {
          void Notification.requestPermission().then(() => {
            setNeedsAllow(notificationsPreferred() && Notification.permission === "denied");
          });
        }}
      >
        Allow device alerts
      </button>
    </div>
  );
}

export function NotificationToggle() {
  const [supported, setSupported] = useState(false);
  const [enabled, setEnabled] = useState(true);
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">("unsupported");
  const [message, setMessage] = useState("");

  useEffect(() => {
    function refresh() {
      const available = typeof window !== "undefined" && "Notification" in window;
      setSupported(available);
      setEnabled(notificationsPreferred());
      setPermission(available ? Notification.permission : "unsupported");
    }
    refresh();
    window.addEventListener(CHANGE_EVENT, refresh);
    return () => window.removeEventListener(CHANGE_EVENT, refresh);
  }, []);

  async function turnOff() {
    setMessage("");
    setNotificationsPreferred(false);
    setEnabled(false);
  }

  async function turnOn() {
    setMessage("");
    setNotificationsPreferred(true);
    setEnabled(true);
    if (!supported) return;
    const next = await Notification.requestPermission();
    setPermission(next);
    if (next !== "granted") setMessage("Device alerts need permission from this browser.");
  }

  async function allowDevice() {
    setMessage("");
    if (!supported) {
      setMessage("This browser does not support notifications.");
      return;
    }
    const next = await Notification.requestPermission();
    setPermission(next);
    if (next !== "granted") setMessage("Device alerts were not allowed.");
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {enabled ? (
        <button className="btn btn-ghost" type="button" onClick={() => void turnOff()}>
          Turn off notifications
        </button>
      ) : (
        <button className="btn btn-primary" type="button" onClick={() => void turnOn()}>
          Turn on notifications
        </button>
      )}
      {enabled && supported && permission !== "granted" && (
        <button className="btn btn-ghost" type="button" onClick={() => void allowDevice()}>
          Allow device alerts
        </button>
      )}
      {enabled && <p className="text-sm text-muted">Notifications are on.</p>}
      {!enabled && <p className="text-sm text-muted">Notifications are off.</p>}
      {message && <p className="text-sm text-muted">{message}</p>}
    </div>
  );
}
