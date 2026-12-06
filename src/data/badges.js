import { computeStreak } from '../utils/dates.js';
import { LESSONS } from './lessons.js';

const lessonsDone = (s) => Object.values(s.lessons).filter((l) => l.completed).length;

export const BADGES = [
  { id: 'first-word', icon: '🌱', name: 'First Steps', desc: 'Practice your first word', test: (s) => s.wordsPracticed >= 1 },
  { id: 'words-100', icon: '📚', name: 'Word Collector', desc: 'Practice 100 words', test: (s) => s.wordsPracticed >= 100 },
  { id: 'words-500', icon: '🏛️', name: 'Wordsmith', desc: 'Practice 500 words', test: (s) => s.wordsPracticed >= 500 },
  { id: 'words-2000', icon: '🧠', name: 'Lexicon Legend', desc: 'Practice 2,000 words', test: (s) => s.wordsPracticed >= 2000 },
  { id: 'speller-50', icon: '✅', name: 'Spelling Pro', desc: '50 correct spellings', test: (s) => s.spelling.correct >= 50 },
  { id: 'perfect', icon: '💯', name: 'Perfect Round', desc: 'Spell every word right in a 10-word round', test: (s) => s.spelling.perfectRounds >= 1 },
  { id: 'speed-30', icon: '🚶', name: 'Warming Up', desc: 'Reach 30 WPM', test: (s) => s.typing.bestWpm >= 30 },
  { id: 'speed-50', icon: '🏃', name: 'Fast Fingers', desc: 'Reach 50 WPM', test: (s) => s.typing.bestWpm >= 50 },
  { id: 'speed-80', icon: '🚀', name: 'Speed Demon', desc: 'Reach 80 WPM', test: (s) => s.typing.bestWpm >= 80 },
  { id: 'accurate', icon: '🎯', name: 'Sharpshooter', desc: '98%+ accuracy in a test (20+ WPM)', test: (s) => s.typing.tests.some((t) => t.acc >= 98 && t.net >= 20) },
  { id: 'marathon', icon: '⏱️', name: 'Marathoner', desc: 'Finish a 5-minute typing test', test: (s) => s.typing.tests.some((t) => t.duration >= 300 && t.completed) },
  { id: 'lesson-1', icon: '⌨️', name: 'Home Row Hero', desc: 'Complete your first typing lesson', test: (s) => lessonsDone(s) >= 1 },
  { id: 'lesson-half', icon: '🎓', name: 'Touch Typist', desc: 'Complete half of all lessons', test: (s) => lessonsDone(s) >= Math.ceil(LESSONS.length / 2) },
  { id: 'lesson-all', icon: '🏆', name: 'Graduate', desc: 'Complete every typing lesson', test: (s) => lessonsDone(s) >= LESSONS.length },
  { id: 'grid-win', icon: '🔍', name: 'Word Hunter', desc: 'Win a Word Grid game', test: (s) => s.grid.won >= 1 },
  { id: 'daily', icon: '📅', name: 'Daily Challenger', desc: 'Finish a daily spelling challenge', test: (s) => Object.keys(s.daily).length >= 1 },
  { id: 'streak-3', icon: '🔥', name: 'On a Roll', desc: '3-day practice streak', test: (s) => computeStreak(s.days) >= 3 },
  { id: 'streak-7', icon: '⚡', name: 'Week Warrior', desc: '7-day practice streak', test: (s) => computeStreak(s.days) >= 7 },
];
