import { useCallback, useEffect, useRef, useState } from 'react';
import { PiTimer, PiLightbulb, PiArrowsClockwise } from 'react-icons/pi';
import Confetti from '../components/Confetti.jsx';
import { GRID_LEVELS, generateGrid, lineCells } from '../utils/gridGenerator.js';
import { recordGrid } from '../utils/progressTracker.js';
import { sfx, speak } from '../utils/sound.js';
import { fmtTime } from '../utils/typingCalculator.js';
import { notify } from '../utils/notify.js';

const MAX_HINTS = 3;

export default function WordGrid() {
  const [level, setLevel] = useState('easy');
  const [game, setGame] = useState(null); // { grid, words, size }
  const [status, setStatus] = useState('idle'); // idle | playing | won | lost
  const [found, setFound] = useState([]); // [{word, cells}]
  const [sel, setSel] = useState([]);
  const [hint, setHint] = useState(null); // [r,c]
  const [hints, setHints] = useState(0);
  const [score, setScore] = useState(0);
  const [left, setLeft] = useState(0);
  const [flash, setFlash] = useState(null); // 'bad' flash for wrong selection
  const startAt = useRef(0);
  const dragging = useRef(false);
  const startCell = useRef(null);
  const gridRef = useRef(null);
  const live = useRef({});
  live.current = { found, score, game };

  const finish = useCallback((won) => {
    const { found: f, score: sc } = live.current;
    const bonus = won ? Math.round(Math.max(0, live.current.left || 0) * 2) : 0;
    const total = sc + bonus;
    setScore(total);
    setStatus(won ? 'won' : 'lost');
    won ? sfx.success() : sfx.fail();
    recordGrid({ won, score: total, found: f.length, seconds: (Date.now() - startAt.current) / 1000 });
  }, []);
  live.current.left = left;

  const start = (lv = level) => {
    try {
      const g = generateGrid(lv);
      setGame({ ...g, size: GRID_LEVELS[lv].size });
      setFound([]); setSel([]); setHint(null); setHints(0); setScore(0);
      setLeft(GRID_LEVELS[lv].seconds);
      startAt.current = Date.now();
      setStatus('playing');
    } catch {
      notify('Could not build a puzzle. Please try again.', 'error');
    }
  };

  useEffect(() => {
    if (status !== 'playing') return undefined;
    const end = startAt.current + GRID_LEVELS[level].seconds * 1000;
    const id = setInterval(() => {
      const rem = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setLeft(rem);
      if (rem <= 0) {
        clearInterval(id);
        finish(false);
      }
    }, 250);
    return () => clearInterval(id);
  }, [status, level, finish]);

  const cellFromPoint = (x, y) => {
    const el = document.elementFromPoint(x, y);
    const cell = el?.closest?.('[data-rc]');
    if (!cell || !gridRef.current?.contains(cell)) return null;
    const [r, c] = cell.dataset.rc.split(',').map(Number);
    return [r, c];
  };

  const commit = (cells) => {
    if (!game || cells.length < 2) return;
    const letters = cells.map(([r, c]) => game.grid[r][c]).join('');
    const rev = [...letters].reverse().join('');
    const hit = game.words.find((w) => !found.some((f) => f.word === w.word) && (w.word === letters || w.word === rev));
    if (hit) {
      const nf = [...found, { word: hit.word, cells }];
      const sc = score + hit.word.length * 10;
      setFound(nf);
      setScore(sc);
      setHint(null);
      sfx.success();
      speak(hit.word.toLowerCase());
      if (nf.length === game.words.length) setTimeout(() => finish(true), 50);
    } else {
      sfx.wrong();
      setFlash(cells);
      setTimeout(() => setFlash(null), 350);
    }
  };

  const down = (e) => {
    if (status !== 'playing') return;
    const cell = cellFromPoint(e.clientX, e.clientY);
    if (!cell) return;
    e.preventDefault();
    try {
      gridRef.current.setPointerCapture?.(e.pointerId);
    } catch {
      /* pointer capture is optional */
    }
    dragging.current = true;
    startCell.current = cell;
    setSel([cell]);
    sfx.key();
  };
  const move = (e) => {
    if (!dragging.current) return;
    const cell = cellFromPoint(e.clientX, e.clientY);
    if (cell) setSel(lineCells(startCell.current, cell, game.size));
  };
  const up = () => {
    if (!dragging.current) return;
    dragging.current = false;
    commit(sel);
    setSel([]);
  };

  const useHint = () => {
    if (status !== 'playing' || hints >= MAX_HINTS) return;
    const remaining = game.words.filter((w) => !found.some((f) => f.word === w.word));
    if (!remaining.length) return;
    const w = remaining[Math.floor(Math.random() * remaining.length)];
    setHint(w.cells[0]);
    setHints(hints + 1);
    setScore((s) => Math.max(0, s - 5));
    notify(`Hint: look for “${w.word[0]}…” (${w.word.length} letters)`, 'info', '💡');
  };

  const key = (r, c) => `${r},${c}`;
  const foundSet = new Set(found.flatMap((f) => f.cells.map(([r, c]) => key(r, c))));
  const selSet = new Set(sel.map(([r, c]) => key(r, c)));
  const flashSet = new Set((flash || []).map(([r, c]) => key(r, c)));

  if (status === 'idle')
    return (
      <div className="container page narrow">
        <div className="page-head"><h1>Word Grid</h1><p className="muted">Find the hidden words. Drag across letters with your mouse or finger.</p></div>
        <div className="card">
          <h3>Choose difficulty</h3>
          <div className="choice-grid">
            {Object.entries(GRID_LEVELS).map(([id, l]) => (
              <button key={id} className={`choice ${level === id ? 'selected' : ''}`} onClick={() => setLevel(id)} aria-pressed={level === id}>
                <strong>{l.label}</strong>
                <span>{l.size}×{l.size} grid · {l.words} words</span>
                <span className="muted">{fmtTime(l.seconds)} · {l.dirs.length > 2 ? (l.dirs.length > 4 ? 'all 8 directions' : 'diagonals') : 'across and down'}</span>
              </button>
            ))}
          </div>
          <button className="btn btn-primary btn-lg" onClick={() => start()}>Start game</button>
        </div>
      </div>
    );

  return (
    <div className="container page">
      <div className="page-head row-between">
        <div><h1>Word Grid</h1><p className="muted">{GRID_LEVELS[level].label} · {found.length}/{game.words.length} found</p></div>
        <div className="btn-row">
          <span className="pill"><PiTimer /> {fmtTime(left)}</span>
          <span className="pill">Score {score}</span>
          <button className="btn btn-outline" onClick={useHint} disabled={status !== 'playing' || hints >= MAX_HINTS}><PiLightbulb /> Hint ({MAX_HINTS - hints})</button>
          <button className="btn btn-outline" onClick={() => start()}><PiArrowsClockwise /> New</button>
          <button className="btn btn-ghost" onClick={() => setStatus('idle')}>Menu</button>
        </div>
      </div>
      <div className="grid-layout">
        <div
          ref={gridRef}
          className="wgrid"
          style={{ gridTemplateColumns: `repeat(${game.size}, 1fr)`, '--n': game.size }}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          role="grid"
          aria-label="Word search grid"
        >
          {game.grid.map((row, r) =>
            row.map((ch, c) => {
              const k = key(r, c);
              const cls = ['wcell', foundSet.has(k) ? 'found' : '', selSet.has(k) ? 'sel' : '', flashSet.has(k) ? 'flash' : '', hint && hint[0] === r && hint[1] === c ? 'hint' : ''].filter(Boolean).join(' ');
              return <div key={k} data-rc={k} className={cls} role="gridcell">{ch}</div>;
            })
          )}
        </div>
        <aside className="card">
          <h3>Words to find</h3>
          <ul className="wordlist">
            {game.words.map((w) => {
              const isFound = found.some((f) => f.word === w.word);
              return <li key={w.word} className={isFound ? 'done' : ''}>{isFound ? w.word : w.word.replace(/./g, (m, i) => (i === 0 && hints > 0 ? m : '•'))} <span className="muted">({w.word.length})</span></li>;
            })}
          </ul>
          <p className="muted small">Words can read forwards{GRID_LEVELS[level].dirs.length > 4 ? ' or backwards' : ''}. Hints cost 5 points.</p>
        </aside>
      </div>

      {(status === 'won' || status === 'lost') && (
        <div className="modal-back" role="dialog" aria-modal="true" aria-label={status === 'won' ? 'You won' : 'Game over'}>
          <div className="modal card center">
            {status === 'won' && <Confetti />}
            <div className="emoji-big">{status === 'won' ? '🏆' : '⏰'}</div>
            <h2>{status === 'won' ? 'You found them all!' : 'Time’s up!'}</h2>
            <p className="muted">{found.length} of {game.words.length} words · Score {score}</p>
            {status === 'lost' && <p>Missed: {game.words.filter((w) => !found.some((f) => f.word === w.word)).map((w) => w.word).join(', ')}</p>}
            <div className="btn-row center-row">
              <button className="btn btn-primary" onClick={() => start()} autoFocus>Play again</button>
              <button className="btn btn-outline" onClick={() => setStatus('idle')}>Change level</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
