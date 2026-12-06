// Minimal pub/sub for toast notifications.
const listeners = new Set();
let nextId = 1;

export function notify(message, type = 'info', icon) {
  const toast = { id: nextId++, message, type, icon };
  listeners.forEach((l) => l(toast));
  return toast.id;
}
export const onNotify = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
