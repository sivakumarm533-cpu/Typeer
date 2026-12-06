export const dateKey = (d = new Date()) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export const todayKey = () => dateKey(new Date());

export function addDays(d, n) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

const active = (day) => day && (day.seconds > 0 || day.words > 0);

/** Consecutive-day streak ending today (or yesterday, if nothing yet today). */
export function computeStreak(days, now = new Date()) {
  let cursor = new Date(now);
  if (!active(days[dateKey(cursor)])) cursor = addDays(cursor, -1);
  let streak = 0;
  while (active(days[dateKey(cursor)])) {
    streak++;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

/** Last `n` days (oldest first) as [{key, label, ...dayStats}] */
export function lastDays(days, n = 7, now = new Date()) {
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = addDays(now, -i);
    const key = dateKey(d);
    out.push({
      key,
      label: d.toLocaleDateString(undefined, { weekday: 'short' }),
      seconds: 0,
      words: 0,
      correct: 0,
      incorrect: 0,
      ...(days[key] || {}),
    });
  }
  return out;
}
