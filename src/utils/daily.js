import { WORDS } from '../data/words.js';
import { hashString, mulberry32, sample } from './random.js';

/** Deterministic words of the day: same for everyone on a given date. */
export const dailyWords = (date, n = 5) => sample(WORDS, n, mulberry32(hashString(`challenge-${date}`)));
export const dailyWord = (date) => {
  const pool = WORDS.filter((w) => w.level >= 2);
  return pool[hashString(`vocab-${date}`) % pool.length];
};
