import { useCallback, useEffect, useRef, useState } from 'react';
import { PiLock, PiCheckCircle, PiArrowsClockwise, PiArrowRight } from 'react-icons/pi';
import Confetti from '../components/Confetti.jsx';
import TypingBox from '../components/TypingBox.jsx';
import VirtualKeyboard from '../components/VirtualKeyboard.jsx';
import useTypingInput from '../hooks/useTypingInput.js';
import { LESSONS, LEVEL_INFO, PASS_ACCURACY } from '../data/lessons.js';
import { computeStats, round1, fmtTime } from '../utils/typingCalculator.js';
import { isLessonUnlocked, recordLesson, useProgress } from '../utils/progressTracker.js';
import { useSettings } from '../utils/settings.js';
import { sfx } from '../utils/sound.js';
import { notify } from '../utils/notify.js';

function LessonRunner({ lesson, onExit, onNext, hasNext }) {
  const { showKeyboard, showFingers } = useSettings();
  const [result, setResult] = useState(null);
  const startedAt = useRef(0);
  const [elapsed, setElapsed] = useState(0);
  const timer = useRef(null);
  const text = lesson.text;

  const onFirstKey = useCallback(() => {
    startedAt.current = performance.now();
    timer.current = setInterval(() => setElapsed((performance.now() - startedAt.current) / 1000), 250);
  }, []);

  const countsRef = useRef(null);
  const onFinish = useCallback(
    (value) => {
      clearInterval(timer.current);
      const seconds = Math.max(1, (performance.now() - startedAt.current) / 1000);
      const c = countsRef.current.current;
      const stats = computeStats({ text, typed: value, keystrokes: c.keystrokes, mistakes: c.mistakes, seconds });
      const passed = stats.accuracy >= PASS_ACCURACY;
      recordLesson({ id: lesson.id, accuracy: stats.accuracy, wpm: stats.net, seconds, typedChars: stats.typedChars, passed });
      setResult({ ...stats, passed });
      passed ? sfx.success() : sfx.fail();
      if (passed && hasNext) notify('Next lesson unlocked!', 'success', '🔓');
    },
    [text, lesson.id, hasNext]
  );

  const { typed, onChange, reset, counts } = useTypingInput(text, { onFirstKey, onFinish });
  countsRef.current = counts;
  useEffect(() => () => clearInterval(timer.current), []);

  const retry = () => {
    clearInterval(timer.current);
    reset();
    setElapsed(0);
    setResult(null);
  };

  const acc = counts.current.keystrokes ? ((counts.current.keystrokes - counts.current.mistakes) / counts.current.keystrokes) * 100 : 100;
  const pct = Math.round((typed.length / text.length) * 100);
  const liveWpm = elapsed > 2 ? Math.round(typed.length / 5 / (elapsed / 60)) : 0;

  return (
    <div className="card">
      <div className="session-head">
        <div><strong>Lesson {lesson.level}.{lesson.order}: {lesson.title}</strong><div className="muted">{lesson.desc}</div></div>
        <button className="btn btn-ghost btn-sm" onClick={onExit}>← All lessons</button>
      </div>
      <div className="live-stats compact">
        <div><span className="ls-val">{pct}%</span><span className="ls-label">complete</span></div>
        <div><span className="ls-val">{Math.round(acc)}%</span><span className="ls-label">accuracy</span></div>
        <div><span className="ls-val">{liveWpm}</span><span className="ls-label">WPM</span></div>
        <div><span className="ls-val">{counts.current.mistakes}</span><span className="ls-label">errors</span></div>
      </div>
      <div className="progress"><div style={{ width: `${pct}%` }} /></div>
      {!result ? (
        <>
          <TypingBox text={text} typed={typed} onChange={onChange} />
          {showKeyboard && <VirtualKeyboard nextChar={text[typed.length]} showFingers={showFingers} listen />}
          <div className="btn-row"><button className="btn btn-outline" onClick={retry}><PiArrowsClockwise /> Restart</button></div>
        </>
      ) : (
        <div className="center result" aria-live="polite">
          {result.passed && <Confetti />}
          <h2>{result.passed ? '🎉 Lesson complete!' : 'Almost there'}</h2>
          <div className="result-grid">
            <div><span className="big-number">{round1(result.accuracy)}%</span><span className="muted">Accuracy (need {PASS_ACCURACY}%)</span></div>
            <div><span className="big-number">{round1(result.net)}</span><span className="muted">Net WPM</span></div>
            <div><span className="big-number">{fmtTime(result.seconds)}</span><span className="muted">Time</span></div>
          </div>
          {!result.passed && <p className="muted">Aim for at least {PASS_ACCURACY}% accuracy. Slow down and try again.</p>}
          <div className="btn-row center-row">
            <button className="btn btn-outline" onClick={retry} autoFocus={!result.passed}><PiArrowsClockwise /> Try again</button>
            {result.passed && hasNext && <button className="btn btn-primary" autoFocus onClick={onNext}>Next lesson <PiArrowRight /></button>}
            {result.passed && !hasNext && <button className="btn btn-primary" onClick={onExit}>Back to lessons</button>}
          </div>
        </div>
      )}
    </div>
  );
}

export default function TypingPractice() {
  const p = useProgress();
  const [activeId, setActiveId] = useState(null);
  const active = LESSONS.find((l) => l.id === activeId);
  const done = Object.values(p.lessons).filter((l) => l.completed).length;
  const overall = Math.round((done / LESSONS.length) * 100);

  const open = (l) => {
    if (!isLessonUnlocked(p, l.id)) return notify('Complete the previous lesson to unlock this one.', 'info', '🔒');
    setActiveId(l.id);
    window.scrollTo({ top: 0 });
  };

  if (active) {
    const idx = LESSONS.indexOf(active);
    const next = LESSONS[idx + 1];
    return (
      <div className="container page">
        <LessonRunner key={active.id} lesson={active} onExit={() => setActiveId(null)} hasNext={!!next} onNext={() => setActiveId(next.id)} />
      </div>
    );
  }

  return (
    <div className="container page">
      <div className="page-head">
        <h1>Typing Practice</h1>
        <p className="muted">Eight levels from the home row to full paragraphs. Score {PASS_ACCURACY}% accuracy to unlock the next lesson.</p>
        <div className="overall">
          <div className="progress"><div style={{ width: `${overall}%` }} /></div>
          <span>{done}/{LESSONS.length} lessons · {overall}%</span>
        </div>
      </div>
      <div className="levels">
        {LEVEL_INFO.map((lv) => {
          const lvDone = lv.lessons.filter((l) => p.lessons[l.id]?.completed).length;
          return (
            <section key={lv.level} className="card level">
              <div className="level-head">
                <div>
                  <h3>Level {lv.level}: {lv.name}</h3>
                  <p className="muted">{lv.tip}</p>
                </div>
                <span className="pill">{lvDone}/{lv.lessons.length}</span>
              </div>
              <div className="lesson-grid">
                {lv.lessons.map((l) => {
                  const unlocked = isLessonUnlocked(p, l.id);
                  const rec = p.lessons[l.id];
                  return (
                    <button key={l.id} className={`lesson ${rec?.completed ? 'done' : ''} ${unlocked ? '' : 'locked'}`} onClick={() => open(l)} aria-disabled={!unlocked}>
                      <span className="lesson-icon">{rec?.completed ? <PiCheckCircle /> : unlocked ? l.order : <PiLock />}</span>
                      <span className="lesson-title">{l.title}</span>
                      <span className="muted small">{rec ? `Best ${rec.bestAcc}% · ${rec.bestWpm} WPM` : unlocked ? 'Ready' : 'Locked'}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
