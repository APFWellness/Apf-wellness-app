type NoteEmail = {
  to: string;
  clientName: string;
  note: string;
  link: string;
};

export function emailProviderStatus() {
  return {
    ready: false,
    provider: null,
    needed: "Email notifications stay off until a studio email key is added.",
  };
}

export async function sendTrainerNoteEmail(message: NoteEmail) {
  void message;
  return { sent: false, reason: emailProviderStatus().needed };
}
