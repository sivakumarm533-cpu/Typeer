import { settingsStore } from './settings.js';

let ctx;
function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function tone(freq, dur = 0.06, type = 'square', vol = 0.04, delay = 0) {
  if (!settingsStore.get().sound) return;
  const a = audio();
  if (!a) return;
  const t = a.currentTime + delay;
  const osc = a.createOscillator();
  const gain = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(a.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export const sfx = {
  key: () => tone(620 + Math.random() * 60, 0.03, 'square', 0.025),
  wrong: () => tone(150, 0.12, 'sawtooth', 0.04),
  success: () => {
    tone(523, 0.12, 'sine', 0.06);
    tone(659, 0.12, 'sine', 0.06, 0.1);
    tone(784, 0.18, 'sine', 0.06, 0.2);
  },
  fail: () => {
    tone(300, 0.15, 'sine', 0.06);
    tone(220, 0.25, 'sine', 0.06, 0.14);
  },
  tick: () => tone(900, 0.04, 'sine', 0.03),
};

// ---------- Text to speech ----------
export const speechSupported = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

export function getVoices() {
  return speechSupported() ? window.speechSynthesis.getVoices().filter((v) => v.lang.startsWith('en')) : [];
}

/** Speak text. Returns false when speech is unavailable or disabled. */
export function speak(text, { rate } = {}) {
  const s = settingsStore.get();
  if (!speechSupported() || !s.speech) return false;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US';
    u.rate = rate || s.speechRate;
    const voice = getVoices().find((v) => v.voiceURI === s.voiceURI);
    if (voice) u.voice = voice;
    window.speechSynthesis.speak(u);
    return true;
  } catch {
    return false;
  }
}

export const stopSpeaking = () => {
  if (speechSupported()) window.speechSynthesis.cancel();
};
