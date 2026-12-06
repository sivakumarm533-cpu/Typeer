import { mulberry32 } from './random.js';

export const normalize = (s) => (s || '').trim().toLowerCase();
export const isCorrectSpelling = (typed, word) => normalize(typed) === normalize(word);

/**
 * Align the typed word with the correct word (Levenshtein alignment) so the UI can
 * highlight exactly which characters are wrong, extra or missing.
 * Returns { typed: [{ch, ok}], correct: [{ch, state}] } where state is 'ok' | 'missing'.
 */
export function diffWord(typedRaw, correctRaw) {
  const a = normalize(typedRaw);
  const b = normalize(correctRaw);
  const n = a.length;
  const m = b.length;
  const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = 0; i <= n; i++) dp[i][0] = i;
  for (let j = 0; j <= m; j++) dp[0][j] = j;
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  const typed = [];
  const correct = [];
  let i = n;
  let j = m;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && a[i - 1] === b[j - 1] && dp[i][j] === dp[i - 1][j - 1]) {
      typed.push({ ch: a[i - 1], ok: true });
      correct.push({ ch: b[j - 1], state: 'ok' });
      i--; j--;
    } else if (i > 0 && j > 0 && dp[i][j] === dp[i - 1][j - 1] + 1) {
      typed.push({ ch: a[i - 1], ok: false });
      correct.push({ ch: b[j - 1], state: 'missing' });
      i--; j--;
    } else if (i > 0 && dp[i][j] === dp[i - 1][j] + 1) {
      typed.push({ ch: a[i - 1], ok: false }); // extra character
      i--;
    } else {
      correct.push({ ch: b[j - 1], state: 'missing' }); // letter left out
      j--;
    }
  }
  return { typed: typed.reverse(), correct: correct.reverse(), distance: dp[n][m] };
}

const VOWELS = 'aeiou';

/** Generate plausible misspellings of a word (for the spelling quiz). */
export function makeMisspellings(word, count = 3, seed = 1) {
  const rand = mulberry32(seed);
  const w = word.toLowerCase();
  const out = new Set();
  const tries = [
    () => { // swap two adjacent letters
      if (w.length < 3) return null;
      const i = 1 + Math.floor(rand() * (w.length - 2));
      return w.slice(0, i) + w[i + 1] + w[i] + w.slice(i + 2);
    },
    () => { // drop a letter
      if (w.length < 4) return null;
      const i = 1 + Math.floor(rand() * (w.length - 2));
      return w.slice(0, i) + w.slice(i + 1);
    },
    () => { // double a letter
      const i = 1 + Math.floor(rand() * (w.length - 1));
      return w.slice(0, i) + w[i - 1] + w.slice(i);
    },
    () => { // change a vowel
      const idx = [...w].map((c, i) => (VOWELS.includes(c) ? i : -1)).filter((i) => i > 0);
      if (!idx.length) return null;
      const i = idx[Math.floor(rand() * idx.length)];
      const alt = VOWELS.replace(w[i], '');
      return w.slice(0, i) + alt[Math.floor(rand() * alt.length)] + w.slice(i + 1);
    },
    () => { // collapse a double letter
      const m = w.match(/(.)\1/);
      return m ? w.replace(m[0], m[1]) : null;
    },
  ];
  let guard = 0;
  while (out.size < count && guard++ < 60) {
    const v = tries[Math.floor(rand() * tries.length)]();
    if (v && v !== w && v.length >= 3) out.add(v);
  }
  return [...out];
}

/** Escape-safe check that an answer contains only letters/apostrophes/hyphens. */
export const looksLikeWord = (s) => /^[a-zA-Z'-]*$/.test(s);
