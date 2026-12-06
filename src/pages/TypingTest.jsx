import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PiArrowsClockwise, PiMedal } from 'react-icons/pi';
import Confetti from '../components/Confetti.jsx';
import TypingBox from '../components/TypingBox.jsx';
import useTypingInput from '../hooks/useTypingInput.js';
import { PASSAGES, DURATIONS, DEFAULT_CUSTOM_TEXT } from '../data/passages.js';
import { computeStats, fmtTime, round1 } from '../utils/typingCalculator.js';
import { recordTypingTest, useProgress } from '../utils/progressTracker.js';
import { shuffle } from '../utils/random.js';
import { sfx } from '../utils/sound.js';
import { notify } from '../utils/notify.js';
import { useLocalStorageValue } from '../hooks/useLocalStorageValue.js';

const MODES = [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard'], ['custom', 'Custom text']];

const buildText = (mode, parts = 3) =>
  shuffle(PASSAGES[mode]).slice(0, parts).join(' ');

export default function TypingTest() {
  const [duration, setDuration] = useState(60);
  const [mode, setMode] = useState('easy');
  const [customDraft, setCustomDraft] = useLocalStorageValue('tm:customText', DEFAULT_CUSTOM_TEXT);
  const [customText, setCustomText] = useState('');
  const [text, setText] = useState(() => buildText('easy'));
  const [phase, setPhase] = useState('idle'); // idle | running | done
  const [elapsed, setElapsed] = useState(0);
  const [result, setResult] = useState(null);
  const startedAt = useRef(0);
  const timer = useRef(null);
  const progress = useProgress();

  const finishRef = useRef(null);
  const onFirstKey = useCallback(() => {
    startedAt.current = performance.now();
    setPhase('running');
    timer.current = setInterval(() => {
      const s = (performance.now() - startedAt.current) / 1000;
      setElapsed(s);
      finishRef.current?.(s);
    }, 100);
  }, []);
  const latest = useRef({});
  const onFinish = useCallback((v) => {
    latest.current.typed = v;
    finishRef.current?.((performance.now() - startedAt.current) / 1000, true);
  }, []);

  const { typed, onChange, reset, counts } = useTypingInput(text, { onFirstKey, onFinish });
  latest.current = { typed, text, duration, mode };

  finishRef.current = (secs, early = false) => {
    if (!timer.current) return;
    if (!early && secs < latest.current.duration) return;
    clearInterval(timer.current);
    timer.current = null;
    const { typed: t, text: tx, duration: d, mode: m } = latest.current;
    // use the full time limit unless the user completed a custom text early
    const seconds = early ? Math.max(secs, 1) : d;
    const stats = computeStats({ text: tx, typed: t, keystrokes: counts.current.keystrokes, mistakes: counts.current.mistakes, seconds });
    const key = `${d}:${m}`;
    const prevBest = progress.typing.best[key];
    const isBest = m !== 'custom' && stats.net > 0 && (!prevBest || stats.net > prevBest.net);
    recordTypingTest({ duration: d, mode: m, gross: stats.gross, net: stats.net, accuracy: stats.accuracy, seconds, typedChars: stats.typedChars, completed: true });
    setResult({ ...stats, isBest, prevBest, duration: d, mode: m });
    setPhase('done');
    isBest ? sfx.success() : sfx.tick();
    if (isBest) notify(`New personal best: ${round1(stats.net)} net WPM!`, 'success', '🏅');
  };

  // Keep the text topped up for long tests so users never run out.
  useEffect(() => {
    if (mode === 'custom' || phase === 'done') return;
    if (typed.length > text.length - 200) setText((t) => `${t} ${buildText(mode, 2)}`);
  }, [typed, text.length, mode, phase]);

  useEffect(() => () => clearInterval(timer.current), []);

  const restart = useCallback(
    (nextMode = mode) => {
      clearInterval(timer.current);
      timer.current = null;
      reset();
      setElapsed(0);
      setResult(null);
      setPhase('idle');
      if (nextMode === 'custom') {
        const t = customText.trim().replace(/\s+/g, ' ');
        setText(t || DEFAULT_CUSTOM_TEXT);
      } else setText(buildText(nextMode));
    },
    [mode, reset, customText]
  );

  // Esc restarts
  useEffect(() => {
    const h = (e) => e.key === 'Escape' && restart();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [restart]);

  const pickMode = (m) => {
    if (m === 'custom') setCustomText(customDraft);
    setMode(m);
    if (m === 'custom') {
      clearInterval(timer.current); timer.current = null; reset(); setElapsed(0); setResult(null); setPhase('idle');
      setText(customDraft.trim().replace(/\s+/g, ' ') || DEFAULT_CUSTOM_TEXT);
    } else restart(m);
  };
  const pickDuration = (s) => { setDuration(s); restart(); };
  const applyCustom = () => {
    const t = customDraft.trim().replace(/\s+/g, ' ');
    if (t.length < 10) return notify('Please enter at least 10 characters of custom text.', 'error');
    setCustomText(customDraft);
    clearInterval(timer.current); timer.current = null; reset(); setElapsed(0); setResult(null); setPhase('idle');
    setText(t);
  };

  const live = useMemo(() => {
    if (phase !== 'running' || elapsed < 1) return { gross: 0, net: 0, accuracy: 100 };
    return computeStats({ text, typed, keystrokes: counts.current.keystrokes, mistakes: counts.current.mistakes, seconds: elapsed });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, elapsed, typed, text]);

  const remaining = Math.max(0, duration - elapsed);
  const bests = Object.entries(progress.typing.best).filter(([k]) => k.startsWith(`${duration}:`));

  return (
    <div className="container page">
      <div className="page-head"><h1>Typing Speed Test</h1><p className="muted">Press Esc anytime to restart. The timer starts when you type your first character.</p></div>

      <div className="card controls">
        <div className="control-group" role="group" aria-label="Duration">
          {DURATIONS.map((d) => (
            <button key={d.seconds} className={`chip ${duration === d.seconds ? 'active' : ''}`} onClick={() => pickDuration(d.seconds)} aria-pressed={duration === d.seconds} disabled={phase === 'running'}>{d.label}</button>
          ))}
        </div>
        <div className="control-group" role="group" aria-label="Passage mode">
          {MODES.map(([id, label]) => (
            <button key={id} className={`chip ${mode === id ? 'active' : ''}`} onClick={() => pickMode(id)} aria-pressed={mode === id} disabled={phase === 'running'}>{label}</button>
          ))}
        </div>
      </div>

      {mode === 'custom' && phase !== 'running' && (
        <div className="card">
          <label htmlFor="custom" className="label">Your text</label>
          <textarea id="custom" className="input" rows={3} value={customDraft} onChange={(e) => setCustomDraft(e.target.value)} />
          <button className="btn btn-outline" onClick={applyCustom}>Use this text</button>
        </div>
      )}

      {phase !== 'done' ? (
        <div className="card">
          <div className="live-stats">
            <div><span className="ls-val">{Math.ceil(remaining)}</span><span className="ls-label">seconds left</span></div>
            <div><span className="ls-val">{Math.round(live.gross)}</span><span className="ls-label">WPM</span></div>
            <div><span className="ls-val">{Math.round(live.net)}</span><span className="ls-label">Net WPM</span></div>
            <div><span className="ls-val">{Math.round(live.accuracy)}%</span><span className="ls-label">Accuracy</span></div>
            <div><span className="ls-val">{counts.current.mistakes}</span><span className="ls-label">Errors</span></div>
          </div>
          <div className="progress"><div style={{ width: `${Math.min(100, (elapsed / duration) * 100)}%` }} /></div>
          <TypingBox text={text} typed={typed} onChange={onChange} windowed />
          <div className="btn-row">
            <button className="btn btn-outline" onClick={() => restart()}><PiArrowsClockwise /> Restart</button>
            {bests.length > 0 && <span className="muted">Best at {DURATIONS.find((d) => d.seconds === duration).label}: {bests.map(([k, v]) => `${k.split(':')[1]} ${v.net} WPM`).join(' · ')}</span>}
          </div>
        </div>
      ) : (
        <div className="card center result" aria-live="polite">
          {result.isBest && <Confetti />}
          <h2>{result.isBest ? <><PiMedal /> New personal best!</> : 'Test complete'}</h2>
          <div className="result-grid six">
            <Stat v={round1(result.gross)} l="Gross WPM" />
            <Stat v={round1(result.net)} l="Net WPM" hi />
            <Stat v={`${round1(result.accuracy)}%`} l="Accuracy" />
            <Stat v={result.typedChars} l="Total characters" />
            <Stat v={result.correctChars} l="Correct characters" />
            <Stat v={result.incorrectChars} l="Incorrect characters" />
            <Stat v={fmtTime(result.seconds)} l="Time taken" />
            <Stat v={result.errors} l="Mistakes made" />
          </div>
          {result.prevBest && !result.isBest && <p className="muted">Your best for this setting is {result.prevBest.net} net WPM.</p>}
          <p className="muted small">Gross = (characters ÷ 5) ÷ minutes. Net = gross minus uncorrected errors per minute. Accuracy counts every wrong keystroke, even ones you fixed.</p>
          <div className="btn-row center-row">
            <button className="btn btn-primary" onClick={() => restart()} autoFocus><PiArrowsClockwise /> Try again</button>
          </div>
        </div>
      )}
    </div>
  );
}

const Stat = ({ v, l, hi }) => (
  <div className={hi ? 'hi' : ''}><span className="big-number">{v}</span><span className="muted">{l}</span></div>
);
