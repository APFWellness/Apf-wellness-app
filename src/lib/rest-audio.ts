import { REST_TIMER_SOUNDS, restTimerSoundMeta, type RestTimerSound } from "@/lib/rest-sounds";

type AudioContextClass = typeof AudioContext;

let sharedContext: AudioContext | null = null;
const voicePlayers = new Map<string, HTMLAudioElement>();
let unlocked = false;

function audioContextClass(): AudioContextClass | null {
  if (typeof window === "undefined") return null;
  return window.AudioContext || (window as unknown as { webkitAudioContext?: AudioContextClass }).webkitAudioContext || null;
}

function getContext() {
  const Ctor = audioContextClass();
  if (!Ctor) return null;
  if (!sharedContext || sharedContext.state === "closed") sharedContext = new Ctor();
  return sharedContext;
}

function voicePlayer(src: string) {
  const existing = voicePlayers.get(src);
  if (existing) return existing;
  const audio = new Audio(src);
  audio.preload = "auto";
  audio.setAttribute("playsinline", "true");
  voicePlayers.set(src, audio);
  return audio;
}

async function unlockVoice(src: string) {
  const audio = voicePlayer(src);
  const wasMuted = audio.muted;
  audio.muted = true;
  try {
    await audio.play();
    audio.pause();
    audio.currentTime = 0;
  } catch {
    // A later tap can unlock playback if this browser still blocks it.
  } finally {
    audio.muted = wasMuted;
  }
}

export async function unlockRestAudio() {
  if (typeof window === "undefined") return;
  const context = getContext();
  if (context?.state === "suspended") {
    try {
      await context.resume();
    } catch {
      // Playback will try again when the alert fires.
    }
  }
  await Promise.all(
    REST_TIMER_SOUNDS.filter((sound) => sound.kind === "voice").map((sound) => unlockVoice(sound.src)),
  );
  unlocked = true;
}

async function playTone(sound: RestTimerSound) {
  const context = getContext();
  if (!context) return false;
  const audio = context;
  const start = () => {
    const now = audio.currentTime;

    function tone(frequency: number, offset: number, duration: number, type: OscillatorType, peak: number) {
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      oscillator.type = type;
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, now + offset);
      gain.gain.exponentialRampToValueAtTime(peak, now + offset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + duration);
      oscillator.connect(gain);
      gain.connect(audio.destination);
      oscillator.start(now + offset);
      oscillator.stop(now + offset + duration + 0.02);
    }

    if (sound === "bell") {
      tone(660, 0, 0.7, "triangle", 0.09);
      tone(990, 0.02, 0.55, "sine", 0.04);
    } else if (sound === "double") {
      tone(740, 0, 0.18, "sine", 0.08);
      tone(740, 0.24, 0.22, "sine", 0.08);
    } else if (sound === "pulse") {
      tone(220, 0, 0.28, "sine", 0.1);
      tone(196, 0.32, 0.34, "sine", 0.08);
    } else {
      tone(880, 0, 0.35, "sine", 0.08);
    }
  };

  if (context.state === "suspended") {
    try {
      await context.resume();
    } catch {
      return false;
    }
  }
  if (audio.state !== "running") return false;
  start();
  return true;
}

async function playVoice(src: string) {
  const audio = voicePlayer(src);
  audio.muted = false;
  audio.currentTime = 0;
  try {
    await audio.play();
    return true;
  } catch {
    if (!unlocked) await unlockRestAudio();
    try {
      await audio.play();
      return true;
    } catch {
      // The browser blocked playback; the visual rest-complete state still shows.
      return false;
    }
  }
}

export async function playRestChime(sound: unknown = "chime") {
  const meta = restTimerSoundMeta(sound);
  if (meta.kind === "silent") return true;
  if (meta.kind === "voice") return playVoice(meta.src);
  return playTone(meta.id);
}
