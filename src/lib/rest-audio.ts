import { REST_TIMER_SOUNDS, normalizeRestTimerSound, restTimerSoundMeta, type RestTimerSound } from "@/lib/rest-sounds";

type AudioContextClass = typeof AudioContext;

const SOUND_KEY = "apf-rest-sound";

let sharedContext: AudioContext | null = null;
const voicePlayers = new Map<string, HTMLAudioElement>();
const voiceBuffers = new Map<string, Promise<AudioBuffer | null>>();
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
    // A later tap can unlock the fallback player if this browser still blocks it.
  } finally {
    audio.muted = wasMuted;
  }
}

function unlockSilentBuffer(context: AudioContext) {
  const buffer = context.createBuffer(1, 1, 22050);
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.connect(context.destination);
  source.start(0);
}

async function loadVoiceBuffer(src: string) {
  const existing = voiceBuffers.get(src);
  if (existing) return existing;
  const pending = (async () => {
    const context = getContext();
    if (!context) return null;
    try {
      const response = await fetch(src);
      if (!response.ok) return null;
      const bytes = await response.arrayBuffer();
      return await context.decodeAudioData(bytes.slice(0));
    } catch {
      return null;
    }
  })();
  voiceBuffers.set(src, pending);
  const buffer = await pending;
  if (!buffer) voiceBuffers.delete(src);
  return buffer;
}

export function rememberRestSound(sound: unknown) {
  const id = normalizeRestTimerSound(sound);
  if (typeof window !== "undefined") window.localStorage.setItem(SOUND_KEY, id);
  return id;
}

export function rememberedRestSound(): RestTimerSound {
  if (typeof window === "undefined") return "chime";
  return normalizeRestTimerSound(window.localStorage.getItem(SOUND_KEY));
}

export async function unlockRestAudio() {
  if (typeof window === "undefined") return;
  const context = getContext();
  if (context) {
    if (context.state === "suspended") {
      try {
        await context.resume();
      } catch {
        // Playback will try again when the alert fires.
      }
    }
    try {
      unlockSilentBuffer(context);
    } catch {
      // Some browsers reject a silent buffer until the context is running.
    }
    void Promise.all(
      REST_TIMER_SOUNDS.filter((sound) => sound.kind === "voice").map((sound) => loadVoiceBuffer(sound.src)),
    );
  }
  await Promise.all(
    REST_TIMER_SOUNDS.filter((sound) => sound.kind === "voice").map((sound) => unlockVoice(sound.src)),
  );
  unlocked = true;
}

async function resumeContext() {
  const context = getContext();
  if (!context) return null;
  if (context.state === "suspended") {
    try {
      await context.resume();
    } catch {
      return null;
    }
  }
  return context.state === "running" ? context : null;
}

async function playTone(sound: RestTimerSound) {
  const context = await resumeContext();
  if (!context) return false;
  const audio = context;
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
  return true;
}

async function playDecodedVoice(src: string) {
  const context = await resumeContext();
  if (!context) return false;
  const buffer = await loadVoiceBuffer(src);
  if (!buffer) return false;
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.connect(context.destination);
  source.start();
  return true;
}

async function playVoiceElement(src: string) {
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
      return false;
    }
  }
}

export function vibrateRestComplete() {
  if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") return;
  try {
    navigator.vibrate([200, 100, 200]);
  } catch {
    // Vibration is optional and missing on some phones.
  }
}

export async function playRestChime(sound: unknown = "chime") {
  const meta = restTimerSoundMeta(sound);
  if (meta.kind === "silent") return true;
  if (meta.kind === "voice") {
    if (await playDecodedVoice(meta.src)) return true;
    if (await playVoiceElement(meta.src)) return true;
    return playTone("chime");
  }
  if (await playTone(meta.id)) return true;
  return playTone("chime");
}
