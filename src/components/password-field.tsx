"use client";

import { useState } from "react";

export function PasswordField({
  value,
  onChange,
  autoComplete,
  placeholder,
  minLength,
  required,
  tone = "app",
  className = "",
}: {
  value: string;
  onChange: (value: string) => void;
  autoComplete?: string;
  placeholder?: string;
  minLength?: number;
  required?: boolean;
  tone?: "app" | "auth";
  className?: string;
}) {
  const [visible, setVisible] = useState(false);
  const inputClass =
    tone === "auth"
      ? "min-h-12 w-full rounded-2xl border border-[rgba(232,166,166,0.22)] bg-white/6 py-2 pl-4 pr-12 text-base text-[#f8f1ea] outline-none focus:border-[#e8a6a6] focus:shadow-[0_0_0_3px_rgba(232,166,166,0.22)]"
      : "field w-full pr-12";

  return (
    <span className={`relative block ${className}`}>
      <input
        className={inputClass}
        type={visible ? "text" : "password"}
        autoComplete={autoComplete}
        placeholder={placeholder}
        minLength={minLength}
        required={required}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      <button
        className={`absolute inset-y-0 right-2 my-auto flex h-9 w-9 items-center justify-center rounded-full ${tone === "auth" ? "text-[#f8f1ea]" : "text-ink"}`}
        type="button"
        aria-label={visible ? "Hide password" : "Show password"}
        onClick={() => setVisible((current) => !current)}
      >
        {visible ? <EyeOffIcon /> : <EyeIcon />}
      </button>
    </span>
  );
}

function EyeIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="2.6" />
    </svg>
  );
}

function EyeOffIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M3 3l18 18" />
      <path d="M10.6 6.2A9.7 9.7 0 0 1 12 6c6 0 9.5 6 9.5 6a16 16 0 0 1-3.2 3.7" />
      <path d="M6.1 6.7A16 16 0 0 0 2.5 12S6 18.5 12 18.5c1.4 0 2.7-.3 3.8-.8" />
    </svg>
  );
}
