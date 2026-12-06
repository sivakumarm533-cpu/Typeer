import { createStore } from './store.js';
import { notify } from './notify.js';
import { BADGES } from '../data/badges.js';
import { computeStreak, todayKey } from './dates.js';
import { LESSONS } from '../data/lessons.js';

export const DEFAULT_PROGRESS = {
  v: 1,
  wordsPracticed: 0,
  days: {}, // 'YYYY-MM-DD' -> { seconds, words, correct, incorrect }
  spelling: { attempted: 0, correct: 0, incorrect: 0, score: 0, bestScore: 0, perfectRounds: 0, missed: {} },
  typing: { bestWpm: 0, tests: [], history: [], best: {} },
  lessons: {}, // id -> { completed, bestAcc, bestWpm, attempts }
  grid: { played: 0, won: 0, bestScore: 0 },
  daily: {}, // date -> { correct, total }
  quiz: { answered: 0, correct: 0 },
  badges: {}, // id -> ISO date
};

export const progressStore = createStore('tm:progress', DEFAULT_PROGRESS);
export const useProgress = progressStore.use;

const MAX_HISTORY = 300;
const r1 = (n) => Math.round(n * 10) / 10;

function day(d) {
  const k = todayKey();
  d.days[k] = d.days[k] || { seconds: 0, words: 0, correct: 0, incorrect: 0 };
  return d.days[k];
}

/** Run a mutation, then award any newly earned badges and notify. */
function commit(mutator) {
  const earned = [];
  progressStore.update((d) => {
    const streakBefore = computeStreak(d.days);
    mutator(d);
    for (const b of BADGES) {
      if (!d.badges[b.id] && b.test(d)) {
        d.badges[b.id] = new Date().toISOString();
        earned.push(b);
      }
    }
    const streakAfter = computeStreak(d.days);
    if (streakAfter > streakBefore && streakAfter > 1) {
      earned.push({ streak: streakAfter });
    }
  });
  earned.forEach((b) =>
    b.streak
      ? notify(`${b.streak}-day streak! Keep it going.`, 'success', '🔥')
      : notify(`Badge unlocked: ${b.name} – ${b.desc}`, 'success', b.icon)
  );
}

export function addTime(seconds) {
  if (!seconds || seconds < 1) return;
  commit((d) => {
    day(d).seconds += Math.round(seconds);
  });
}

export function recordSpelling({ word, correct }) {
  commit((d) => {
    const s = d.spelling;
    s.attempted++;
    d.wordsPracticed++;
    const t = day(d);
    t.words++;
    if (correct) {
      s.correct++;
      t.correct++;
    } else {
      s.incorrect++;
      t.incorrect++;
      s.missed[word] = (s.missed[word] || 0) + 1;
    }
  });
}

export function recordSpellingRound({ score, correct, total, seconds }) {
  commit((d) => {
    d.spelling.score += score;
    d.spelling.bestScore = Math.max(d.spelling.bestScore, score);
    if (total >= 10 && correct === total) d.spelling.perfectRounds++;
    day(d).seconds += Math.round(seconds || 0);
  });
}

export function recordTypingTest({ duration, mode, gross, net, accuracy, seconds, typedChars, completed = true }) {
  let record = false;
  commit((d) => {
    const entry = { t: Date.now(), mode, duration, wpm: r1(gross), net: r1(net), acc: r1(accuracy), completed };
    d.typing.tests.push(entry);
    d.typing.tests = d.typing.tests.slice(-MAX_HISTORY);
    d.typing.history.push({ t: entry.t, wpm: entry.net, acc: entry.acc, src: 'test' });
    d.typing.history = d.typing.history.slice(-MAX_HISTORY);
    d.typing.bestWpm = Math.max(d.typing.bestWpm, entry.net);
    if (mode !== 'custom') {
      const key = `${duration}:${mode}`;
      const prev = d.typing.best[key];
      if (!prev || entry.net > prev.net) {
        d.typing.best[key] = { net: entry.net, wpm: entry.wpm, acc: entry.acc, t: entry.t };
        record = entry.net > 0;
      }
    }
    const words = Math.round(typedChars / 5);
    d.wordsPracticed += words;
    const t = day(d);
    t.words += words;
    t.seconds += Math.round(seconds);
  });
  return record;
}

export function recordLesson({ id, accuracy, wpm, seconds, typedChars, passed }) {
  commit((d) => {
    const l = d.lessons[id] || { completed: false, bestAcc: 0, bestWpm: 0, attempts: 0 };
    l.attempts++;
    l.bestAcc = Math.max(l.bestAcc, r1(accuracy));
    l.bestWpm = Math.max(l.bestWpm, r1(wpm));
    if (passed) l.completed = true;
    d.lessons[id] = l;
    d.typing.history.push({ t: Date.now(), wpm: r1(wpm), acc: r1(accuracy), src: 'lesson' });
    d.typing.history = d.typing.history.slice(-MAX_HISTORY);
    d.typing.bestWpm = Math.max(d.typing.bestWpm, r1(wpm));
    const words = Math.round(typedChars / 5);
    d.wordsPracticed += words;
    const t = day(d);
    t.words += words;
    t.seconds += Math.round(seconds);
  });
}

export function recordGrid({ won, score, found, seconds }) {
  commit((d) => {
    d.grid.played++;
    if (won) d.grid.won++;
    d.grid.bestScore = Math.max(d.grid.bestScore, score);
    d.wordsPracticed += found;
    const t = day(d);
    t.words += found;
    t.seconds += Math.round(seconds);
  });
}

export function recordDaily(date, correct, total) {
  commit((d) => {
    d.daily[date] = { correct, total };
  });
}

export function recordQuizAnswer(correct) {
  commit((d) => {
    d.quiz.answered++;
    if (correct) d.quiz.correct++;
    d.wordsPracticed++;
    day(d).words++;
  });
}

export function resetProgress() {
  progressStore.reset();
}

// ---------- selectors ----------
export function getStats(p) {
  const hist = p.typing.history.slice(-50);
  let avgAcc;
  if (hist.length) avgAcc = hist.reduce((a, h) => a + h.acc, 0) / hist.length;
  else if (p.spelling.attempted) avgAcc = (p.spelling.correct / p.spelling.attempted) * 100;
  else avgAcc = 0;
  return {
    totalWords: p.wordsPracticed,
    streak: computeStreak(p.days),
    bestWpm: p.typing.bestWpm,
    avgAccuracy: Math.round(avgAcc * 10) / 10,
    lessonsDone: Object.values(p.lessons).filter((l) => l.completed).length,
    lessonsTotal: LESSONS.length,
  };
}

/** A lesson is unlocked when every earlier lesson is complete. */
export function isLessonUnlocked(p, lessonId) {
  const idx = LESSONS.findIndex((l) => l.id === lessonId);
  if (idx <= 0) return true;
  return !!p.lessons[LESSONS[idx - 1].id]?.completed;
}
