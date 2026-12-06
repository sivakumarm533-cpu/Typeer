import { GRID_WORDS } from '../data/words.js';
import { sample, shuffle } from './random.js';

export const GRID_LEVELS = {
  easy: { label: 'Easy', size: 8, words: 6, seconds: 150, maxLen: 6, dirs: [[0, 1], [1, 0]] },
  medium: { label: 'Medium', size: 10, words: 8, seconds: 180, maxLen: 8, dirs: [[0, 1], [1, 0], [1, 1], [-1, 1]] },
  hard: { label: 'Hard', size: 12, words: 10, seconds: 210, maxLen: 9, dirs: [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1]] },
};

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/** Build a puzzle: returns { grid: string[][], words: [{word, cells:[[r,c]...]}] } */
export function generateGrid(levelKey) {
  const cfg = GRID_LEVELS[levelKey];
  const n = cfg.size;
  for (let attempt = 0; attempt < 30; attempt++) {
    const grid = Array.from({ length: n }, () => Array(n).fill(''));
    const pool = GRID_WORDS.filter((w) => w.upper.length <= Math.min(cfg.maxLen, n) && w.upper.length >= 4);
    const picks = sample(pool, cfg.words * 2).sort((a, b) => b.upper.length - a.upper.length);
    const placed = [];
    for (const w of picks) {
      if (placed.length >= cfg.words) break;
      const word = w.upper;
      const options = [];
      for (let r = 0; r < n; r++)
        for (let c = 0; c < n; c++)
          for (const [dr, dc] of cfg.dirs) {
            const er = r + dr * (word.length - 1);
            const ec = c + dc * (word.length - 1);
            if (er < 0 || er >= n || ec < 0 || ec >= n) continue;
            let ok = true;
            for (let k = 0; k < word.length && ok; k++) {
              const cell = grid[r + dr * k][c + dc * k];
              if (cell && cell !== word[k]) ok = false;
            }
            if (ok) options.push([r, c, dr, dc]);
          }
      if (!options.length) continue;
      const [r, c, dr, dc] = options[Math.floor(Math.random() * options.length)];
      const cells = [];
      for (let k = 0; k < word.length; k++) {
        grid[r + dr * k][c + dc * k] = word[k];
        cells.push([r + dr * k, c + dc * k]);
      }
      placed.push({ word, cells, definition: w.definition });
    }
    if (placed.length < cfg.words) continue;
    for (let r = 0; r < n; r++)
      for (let c = 0; c < n; c++) if (!grid[r][c]) grid[r][c] = ALPHABET[Math.floor(Math.random() * 26)];
    return { grid, words: shuffle(placed) };
  }
  throw new Error('Could not generate a puzzle');
}

/** Cells along a straight line (snapped to 8 directions) from a start to a current cell. */
export function lineCells(start, cur, size) {
  const dr = cur[0] - start[0];
  const dc = cur[1] - start[1];
  const ar = Math.abs(dr);
  const ac = Math.abs(dc);
  let sr = 0;
  let sc = 0;
  let len = 0;
  if (ar === 0 && ac === 0) return [start];
  if (ar > ac * 2) { sr = Math.sign(dr); len = ar; }
  else if (ac > ar * 2) { sc = Math.sign(dc); len = ac; }
  else { sr = Math.sign(dr); sc = Math.sign(dc); len = Math.max(Math.min(ar, ac), 1); }
  const out = [];
  for (let k = 0; k <= len; k++) {
    const r = start[0] + sr * k;
    const c = start[1] + sc * k;
    if (r < 0 || c < 0 || r >= size || c >= size) break;
    out.push([r, c]);
  }
  return out;
}
