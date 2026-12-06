import { useCallback, useEffect, useRef, useState } from 'react';
import { PiCheck, PiX, PiArrowRight, PiSkipForward } from 'react-icons/pi';
import SpeakButton from './SpeakButton.jsx';
import { diffWord, isCorrectSpelling } from '../utils/spellingValidator.js';
import { recordSpelling, recordSpellingRound, addTime } from '../utils/progressTracker.js';
import { sfx, speak, speechSupported, stopSpeaking } from '../utils/sound.js';
import { useSettings } from '../utils/settings.js';

export const MODES = {
  audio: { label: 'Audio', desc: 'Listen to the word and type it.' },
  visual: { label: 'Visual', desc: 'Read the definition and type the word.' },
  challenge: { label: 'Challenge', desc: 'Hear the word (max 2 plays). No hints at all.' },
  timed: { label: 'Timed', desc: '60 seconds. Spell as many as you can.' },
};
const TIMED_SECONDS = 60;

const mask = (sentence, word) => sentence.replace(new RegExp(word, 'ig'), '_'.repeat(word.length));

export default function SpellingSession({ words, mode, onFinish, onQuit, title }) {
  const { speech } = useSettings();
  const canSpeak = speechSupported() && speech;
  const [i, setI] = useState(0);
  const [input, setInput] = useState('');
  const [phase, setPhase] = useState('ask'); // ask | feedback
  const [last, setLast] = useState(null);
  const [results, setResults] = useState([]);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [plays, setPlays] = useState(0);
  const [left, setLeft] = useState(TIMED_SECONDS);
  const startedAt = useRef(Date.now());
  const endAt = useRef(Date.now() + TIMED_SECONDS * 1000);
  const inputRef = useRef(null);
  const finished = useRef(false);
  const nextTimer = useRef(null);
  const timed = mode === 'timed';
  const word = words[i];

  const finish = useCallback(
    (res, sc) => {
      if (finished.current) return;
      finished.current = true;
      clearTimeout(nextTimer.current);
      stopSpeaking();
      const correct = res.filter((r) => r.correct).length;
      const seconds = (Date.now() - startedAt.current) / 1000;
      recordSpellingRound({ score: sc, correct, total: res.length, seconds });
      correct === res.length && res.length > 0 ? sfx.success() : sfx.tick();
      onFinish({ results: res, score: sc, correct, total: res.length, seconds });
    },
    [onFinish]
  );
  const state = useRef({});
  state.current = { results, score };

  // countdown for timed mode
  useEffect(() => {
    if (!timed) return undefined;
    const id = setInterval(() => {
      const rem = Math.max(0, Math.ceil((endAt.current - Date.now()) / 1000));
      setLeft(rem);
      if (rem <= 0) {
        clearInterval(id);
        finish(state.current.results, state.current.score);
      }
    }, 250);
    return () => clearInterval(id);
  }, [timed, finish]);

  // speak automatically for audio-driven modes
  useEffect(() => {
    if (phase !== 'ask' || !word) return;
    setPlays(0);
    if ((mode === 'audio' || mode === 'challenge') && canSpeak) {
      const t = setTimeout(() => {
        speak(word.word);
        setPlays(1);
      }, 250);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [i, phase, mode, word, canSpeak]);

  useEffect(() => {
    if (phase === 'ask') inputRef.current?.focus();
  }, [phase, i]);

  useEffect(() => () => { clearTimeout(nextTimer.current); stopSpeaking(); }, []);

  const advance = useCallback(
    (res, sc) => {
      clearTimeout(nextTimer.current);
      if (i + 1 >= words.length) return finish(res, sc);
      setI((n) => n + 1);
      setInput('');
      setPhase('ask');
      setLast(null);
    },
    [i, words.length, finish]
  );

  const submit = (e, skipped = false) => {
    e?.preventDefault();
    if (phase === 'feedback') return advance(results, score);
    if (!skipped && !input.trim()) {
      inputRef.current?.focus();
      return;
    }
    const correct = !skipped && isCorrectSpelling(input, word.word);
    const newStreak = correct ? streak + 1 : 0;
    const pts = correct ? (10 + Math.min(streak, 5) * 2) * (mode === 'challenge' ? 2 : 1) : 0;
    const res = [...results, { word: word.word, typed: skipped ? '' : input.trim(), correct }];
    const sc = score + pts;
    recordSpelling({ word: word.word, correct });
    correct ? sfx.success() : sfx.fail();
    setResults(res);
    setScore(sc);
    setStreak(newStreak);
    setLast({ correct, pts, typed: input.trim(), diff: correct ? null : diffWord(input, word.word) });
    setPhase('feedback');
    if (timed) nextTimer.current = setTimeout(() => advance(res, sc), correct ? 700 : 1800);
  };

  if (!word) return <div className="empty-state">No words available for this selection.</div>;

  const progress = timed ? (left / TIMED_SECONDS) * 100 : (i / words.length) * 100;
  const showDef = mode === 'visual' || mode === 'timed' || (mode === 'audio' && !canSpeak);
  const maxPlays = mode === 'challenge' ? 2 : Infinity;
  const needsAudioFallback = (mode === 'audio' || mode === 'challenge') && !canSpeak;

  return (
    <div className="card session">
      <div className="session-head">
        <div>
          <strong>{title || `${MODES[mode].label} mode`}</strong>
          <span className="muted"> · {timed ? `${left}s left` : `Word ${i + 1} of ${words.length}`}</span>
        </div>
        <div className="session-score" aria-live="polite">
          <span className="pill">Score {score}</span>
          {streak > 1 && <span className="pill warn">🔥 {streak}</span>}
          <button className="btn btn-ghost btn-sm" onClick={() => finish(results, score)}>End</button>
          <button className="btn btn-ghost btn-sm" onClick={onQuit}>Quit</button>
        </div>
      </div>
      <div className="progress" role="progressbar" aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100}>
        <div style={{ width: `${progress}%` }} />
      </div>

      <div className="prompt">
        {needsAudioFallback && <p className="notice">Speech isn’t available here, so the definition is shown instead.</p>}
        {(mode === 'audio' || mode === 'challenge') && canSpeak && (
          <div className="listen-row">
            <SpeakButton
              text={word.word}
              label={plays ? 'Play again' : 'Listen'}
              className="btn btn-primary btn-lg"
              disabled={phase === 'feedback' ? false : plays >= maxPlays}
              onPlay={() => setPlays((p) => p + 1)}
            />
            <SpeakButton text={word.word} rate={0.5} label="Slowly" onPlay={() => setPlays((p) => p + 1)} disabled={phase === 'ask' && plays >= maxPlays} />
            {mode === 'challenge' && <span className="muted">{Math.max(0, maxPlays - plays)} plays left</span>}
          </div>
        )}
        {showDef && (
          <div className="def">
            <div className="def-label">Definition</div>
            <p className="def-text">{word.definition}</p>
            {mode !== 'timed' && (
              <p className="muted example">“{mask(word.example, word.word)}”</p>
            )}
            {canSpeak && (
              <SpeakButton text={word.word} label="Hear it" className="btn btn-ghost btn-sm" />
            )}
          </div>
        )}
        {mode === 'audio' && canSpeak && phase === 'ask' && (
          <div className="letters" aria-label={`${word.word.length} letters`}>
            {[...word.word].map((_, k) => <span key={k} className="blank" />)}
          </div>
        )}
        {mode === 'challenge' && canSpeak && <p className="muted">No definition, no letter count. Trust your ears.</p>}
        {mode === 'visual' && <p className="muted">{word.word.length} letters, starts with “{word.word[0].toUpperCase()}”</p>}
      </div>

      <form onSubmit={submit} className="answer-row">
        <input
          ref={inputRef}
          className={`input input-lg ${phase === 'feedback' ? (last.correct ? 'ok' : 'bad') : ''}`}
          value={input}
          onChange={(e) => { setInput(e.target.value); if (e.target.value.length > input.length) sfx.key(); }}
          disabled={phase === 'feedback'}
          placeholder="Type the spelling…"
          aria-label="Type the spelling of the word"
          autoCapitalize="off" autoComplete="off" autoCorrect="off" spellCheck={false}
        />
        {phase === 'ask' ? (
          <>
            <button type="submit" className="btn btn-primary btn-lg"><PiCheck /> Check</button>
            <button type="button" className="btn btn-outline btn-lg" onClick={(e) => submit(e, true)} title="Skip this word"><PiSkipForward /> Skip</button>
          </>
        ) : (
          !timed && <button type="submit" className="btn btn-primary btn-lg" autoFocus>{i + 1 >= words.length ? 'Finish' : 'Next'} <PiArrowRight /></button>
        )}
      </form>

      {phase === 'feedback' && last && (
        <div className={`feedback ${last.correct ? 'good' : 'wrong'}`} role="alert">
          <div className="feedback-title">
            {last.correct ? <><PiCheck /> Correct! +{last.pts} points</> : <><PiX /> Not quite</>}
          </div>
          {!last.correct && (
            <div className="diff">
              <div>
                <span className="muted">You typed: </span>
                {last.typed ? last.diff.typed.map((c, k) => <span key={k} className={c.ok ? 'dc ok' : 'dc bad'}>{c.ch}</span>) : <em>(skipped)</em>}
              </div>
              <div>
                <span className="muted">Correct: </span>
                {last.diff.correct.map((c, k) => <span key={k} className={c.state === 'ok' ? 'dc ok' : 'dc miss'}>{c.ch}</span>)}
              </div>
            </div>
          )}
          <p><strong>{word.word}</strong>: {word.definition}</p>
          <p className="muted">Example: “{word.example}”</p>
        </div>
      )}
    </div>
  );
}
