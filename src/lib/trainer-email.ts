type NoteEmail = {
  to: string;
  clientName: string;
  note: string;
  link: string;
};

export function emailProviderStatus() {
  if (process.env.RESEND_API_KEY?.trim()) return { ready: true, provider: "resend" as const };
  return {
    ready: false,
    provider: null,
    needed: "Set RESEND_API_KEY, and optionally NOTE_EMAIL_FROM, so trainer note emails can send.",
  };
}

export async function sendTrainerNoteEmail(message: NoteEmail) {
  const key = process.env.RESEND_API_KEY?.trim();
  if (!key || !message.to) {
    return { sent: false, reason: emailProviderStatus().needed ?? "No trainer email address" };
  }
  const from = process.env.NOTE_EMAIL_FROM?.trim() || "APF Wellness <notes@apfwellness.com>";
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      authorization: `Bearer ${key}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [message.to],
      subject: `${message.clientName} posted a workout note`,
      text: `${message.clientName} posted a note:\n\n${message.note}\n\nOpen the client: ${message.link}`,
    }),
  });
  if (!response.ok) {
    return { sent: false, reason: `Email provider returned ${response.status}` };
  }
  return { sent: true, reason: "" };
}
