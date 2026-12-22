"use client";

import { useEffect, useState } from "react";

export function notificationsEnabled() {
  return typeof window !== "undefined" && window.localStorage.getItem("apf-notifications") === "1" && Notification.permission === "granted";
}

export function NotificationToggle() {
  const [supported, setSupported] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    setSupported(typeof window !== "undefined" && "Notification" in window);
    setEnabled(notificationsEnabled());
  }, []);

  async function toggle() {
    setMessage("");
    if (!supported) {
      setMessage("This browser does not support notifications.");
      return;
    }
    if (enabled) {
      window.localStorage.setItem("apf-notifications", "0");
      setEnabled(false);
      return;
    }
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      setMessage("Notifications were not allowed.");
      setEnabled(false);
      return;
    }
    window.localStorage.setItem("apf-notifications", "1");
    setEnabled(true);
  }

  if (!supported) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button className="btn btn-ghost" type="button" onClick={() => void toggle()}>
        {enabled ? "Notifications on" : "Enable Notifications"}
      </button>
      {message && <p className="text-sm text-muted">{message}</p>}
    </div>
  );
}
