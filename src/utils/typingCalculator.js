/**
 * Typing metrics.
 *
 * Standard definitions (a "word" is 5 characters, including spaces):
 *   Gross WPM = (typed characters / 5) / minutes
 *   Net WPM   = (typed characters / 5 - uncorrected errors) / minutes   (never below 0)
 *   Accuracy  = correct keystrokes / total keystrokes * 100
 */
export const CHARS_PER_WORD = 5;

/** Compare typed text to the target, character by character. */
export function compareText(text, typed) {
  let correct = 0;
  let incorrect = 0;
  const n = Math.min(text.length, typed.length);
  for (let i = 0; i < n; i++) {
    if (typed[i] === text[i]) correct++;
    else incorrect++;
  }
  return { correct, incorrect, total: n };
}

export function grossWpm(typedChars, seconds) {
  if (!seconds || seconds <= 0) return 0;
  return typedChars / CHARS_PER_WORD / (seconds / 60);
}

export function netWpm(typedChars, uncorrectedErrors, seconds) {
  if (!seconds || seconds <= 0) return 0;
  const net = (typedChars / CHARS_PER_WORD - uncorrectedErrors) / (seconds / 60);
  return Math.max(0, net);
}

/** Accuracy in percent from keystroke counts. Returns 100 when nothing typed. */
export function accuracyPct(correctKeystrokes, totalKeystrokes) {
  if (!totalKeystrokes) return 100;
  return Math.max(0, Math.min(100, (correctKeystrokes / totalKeystrokes) * 100));
}

/**
 * Full stats snapshot.
 * @param {string} text target text
 * @param {string} typed what the user has typed so far
 * @param {number} keystrokes total characters entered (including later-corrected ones)
 * @param {number} mistakes   wrong characters entered (including later-corrected ones)
 * @param {number} seconds    elapsed seconds
 */
export function computeStats({ text, typed, keystrokes, mistakes, seconds }) {
  const { correct, incorrect } = compareText(text, typed);
  const typedChars = typed.length;
  return {
    typedChars,
    correctChars: correct,
    incorrectChars: incorrect,
    errors: mistakes,
    gross: grossWpm(typedChars, seconds),
    net: netWpm(typedChars, incorrect, seconds),
    accuracy: accuracyPct(keystrokes - mistakes, keystrokes),
    seconds,
  };
}

export const round1 = (n) => Math.round(n * 10) / 10;
export const fmtTime = (s) => {
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${String(sec).padStart(2, '0')}`;
};
