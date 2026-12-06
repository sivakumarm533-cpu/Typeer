import test from 'node:test';
import assert from 'node:assert/strict';

const mem = {};
globalThis.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); } };

const calc = await import('../src/utils/typingCalculator.js');
const sv = await import('../src/utils/spellingValidator.js');
const grid = await import('../src/utils/gridGenerator.js');
const lt = await import('../src/utils/languageTool.js');
const kb = await import('../src/utils/keyboardLayout.js');
const dates = await import('../src/utils/dates.js');
const words = await import('../src/data/words.js');
const lessons = await import('../src/data/lessons.js');
const pt = await import('../src/utils/progressTracker.js');

test('WPM formulas', () => {
  // 300 chars in 60s = 60 gross WPM
  assert.equal(calc.grossWpm(300, 60), 60);
  // 5 uncorrected errors in 1 minute -> 55 net
  assert.equal(calc.netWpm(300, 5, 60), 55);
  assert.equal(calc.netWpm(10, 50, 60), 0);
  assert.equal(calc.accuracyPct(95, 100), 95);
  assert.equal(calc.accuracyPct(0, 0), 100);
  const s = calc.computeStats({ text: 'hello world', typed: 'hellx world', keystrokes: 12, mistakes: 2, seconds: 6 });
  assert.equal(s.correctChars, 10); assert.equal(s.incorrectChars, 1);
  assert.equal(Math.round(s.accuracy * 10) / 10, 83.3);
});

test('spelling diff & misspellings', () => {
  assert.ok(sv.isCorrectSpelling(' Receive ', 'receive'));
  const d = sv.diffWord('recieve', 'receive');
  assert.equal(d.distance, 2);
  assert.equal(d.correct.map((c) => c.ch).join(''), 'receive');
  assert.equal(d.typed.map((c) => c.ch).join(''), 'recieve');
  const miss = sv.diffWord('necesary', 'necessary');
  assert.equal(miss.correct.filter((c) => c.state === 'missing').length, 1);
  const bad = sv.makeMisspellings('necessary', 3, 7);
  assert.equal(bad.length, 3);
  bad.forEach((b) => assert.notEqual(b, 'necessary'));
});

test('word database', () => {
  assert.ok(words.WORDS.length >= 500, `have ${words.WORDS.length}`);
  assert.equal(new Set(words.WORDS.map((w) => w.key)).size, words.WORDS.length);
  words.WORDS.forEach((w) => assert.ok(w.definition && w.example, w.word));
});

test('grid generator places every word', () => {
  for (const lv of Object.keys(grid.GRID_LEVELS)) {
    for (let n = 0; n < 15; n++) {
      const g = grid.generateGrid(lv);
      assert.equal(g.words.length, grid.GRID_LEVELS[lv].words);
      for (const w of g.words) assert.equal(w.cells.map(([r, c]) => g.grid[r][c]).join(''), w.word);
    }
  }
  const cells = grid.lineCells([2, 2], [2, 6], 10);
  assert.equal(cells.length, 5);
  assert.deepEqual(grid.lineCells([0, 0], [4, 5], 10).at(-1), [4, 4]);
});

test('languageTool helpers', () => {
  const text = 'I recieve alot of mail';
  const issues = [
    { id: 0, offset: 2, length: 7, replacements: ['receive'] },
    { id: 1, offset: 10, length: 4, replacements: ['a lot'] },
  ];
  const r = lt.applyReplacement(text, issues, 0, 'receive');
  assert.equal(r.text, 'I receive alot of mail');
  const r2 = lt.applyReplacement(r.text, r.issues, 1, 'a lot');
  assert.equal(r2.text, 'I receive a lot of mail');
  assert.equal(lt.segments(text, issues).map((s) => s.text).join(''), text);
});

test('keyboard finger mapping', () => {
  assert.equal(kb.keyInfo('a').finger, 'Lp');
  assert.deepEqual(kb.keyInfo('A'), { id: 'a', finger: 'Lp', shift: 'RShift' });
  assert.equal(kb.keyInfo('J').shift, 'LShift');
  assert.equal(kb.keyInfo('!').id, '1');
  assert.equal(kb.keyInfo(' ').finger, 'T');
  // every character used in lessons must be typeable
  for (const l of lessons.LESSONS) for (const ch of l.text) assert.ok(kb.keyInfo(ch), `${l.id}: ${JSON.stringify(ch)}`);
});

test('streak', () => {
  const now = new Date(2026, 5, 10);
  const days = { '2026-06-10': { seconds: 5, words: 1 }, '2026-06-09': { seconds: 5, words: 0 }, '2026-06-07': { seconds: 5, words: 1 } };
  assert.equal(dates.computeStreak(days, now), 2);
  assert.equal(dates.computeStreak({}, now), 0);
});

test('progress tracking, badges and lesson unlocking', () => {
  pt.resetProgress();
  assert.equal(pt.isLessonUnlocked(pt.progressStore.get(), lessons.LESSONS[1].id), false);
  pt.recordSpelling({ word: 'receive', correct: false });
  pt.recordSpelling({ word: 'cat', correct: true });
  let p = pt.progressStore.get();
  assert.equal(p.spelling.attempted, 2); assert.equal(p.spelling.missed.receive, 1);
  assert.ok(p.badges['first-word']);
  const best = pt.recordTypingTest({ duration: 60, mode: 'easy', gross: 55, net: 50, accuracy: 97, seconds: 60, typedChars: 275 });
  assert.equal(best, true);
  p = pt.progressStore.get();
  assert.equal(p.typing.bestWpm, 50); assert.ok(p.badges['speed-50']);
  pt.recordLesson({ id: lessons.LESSONS[0].id, accuracy: 95, wpm: 20, seconds: 30, typedChars: 100, passed: true });
  p = pt.progressStore.get();
  assert.equal(pt.isLessonUnlocked(p, lessons.LESSONS[1].id), true);
  assert.equal(pt.getStats(p).lessonsDone, 1);
  assert.ok(JSON.parse(mem['tm:progress']).wordsPracticed > 0, 'persisted to localStorage');
});
