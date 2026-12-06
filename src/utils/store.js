import { useSyncExternalStore } from 'react';

/** Tiny persistent external store (LocalStorage-backed) usable from React and plain modules. */
export function createStore(key, defaults) {
  const listeners = new Set();
  const fresh = () => JSON.parse(JSON.stringify(defaults));

  const load = () => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) return { ...fresh(), ...JSON.parse(raw) };
    } catch {
      /* corrupted or blocked storage: fall back to defaults */
    }
    return fresh();
  };

  let state = load();

  const get = () => state;
  const subscribe = (fn) => {
    listeners.add(fn);
    return () => listeners.delete(fn);
  };
  const set = (next) => {
    state = next;
    try {
      localStorage.setItem(key, JSON.stringify(state));
    } catch {
      /* storage full or unavailable – keep working in memory */
    }
    listeners.forEach((l) => l());
  };
  /** Mutate a deep copy of the state, then save it. */
  const update = (fn) => {
    const draft = JSON.parse(JSON.stringify(state));
    const result = fn(draft);
    set(result || draft);
  };
  const reset = () => set(fresh());
  const use = () => useSyncExternalStore(subscribe, get);

  return { get, set, update, reset, subscribe, use };
}
