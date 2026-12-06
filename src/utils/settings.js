import { createStore } from './store.js';

export const DEFAULT_SETTINGS = {
  sound: true, // keyboard / feedback sound effects
  speech: true, // text-to-speech
  speechRate: 0.9,
  voiceURI: '',
  fontScale: 1,
  dyslexiaFont: false,
  highContrast: false,
  reduceMotion: false,
  showKeyboard: true,
  showFingers: true,
};

export const settingsStore = createStore('tm:settings', DEFAULT_SETTINGS);
export const useSettings = settingsStore.use;
export const setSetting = (key, value) => settingsStore.update((s) => void (s[key] = value));
