import { useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import Confetti from '../components/Confetti.jsx';
import SpellingSession, { MODES } from '../components/SpellingSession.jsx';
import SpellingQuiz from '../components/SpellingQuiz.jsx';
import WordSearch from '../components/WordSearch.jsx';
import { Donut } from '../components/Charts.jsx';
import { DIFFICULTIES, wordsByLevel } from '../data/words.js';
import { sample, shuffle } from '../utils/random.js';
import { dailyWords } from '../utils/daily.js';
import { todayKey } from '../utils/dates.js';
import { recordDaily, useProgress } from '../utils/progressTracker.js';
import { notify } from '../utils/notify.js';

const TABS = [
  ['practice', 'Practice'],
  ['daily', 'Daily Challenge'],
  ['quiz', 'Spelling Quiz'],
  ['search', 'Word Search'],
];

function Results({ r, onAgain, onBack, extra }) {
  return (
    <div className="card center">
      {r.total > 0 && r.correct === r.total && <Confetti />}
      <h2>{r.total && r.correct === r.total ? '🎉 Perfect round!' : 'Round complete'}</h2>
      <div className="result-grid">
        <div><span className="big-number">{r.score}</span><span className="muted">Score</span></div>
        <div><span className="big-number">{r.correct}/{r.total}</span><span className="muted">Correct</span></div>
        <div><span className="big-number">{r.total ? Math.round((r.correct / r.total) * 100) : 0}%</span><span className="muted">Accuracy</span></div>
      </div>
      {r.results.some((x) => !x.correct) && (
        <div className="review">
          <h3>Words to review</h3>
          <ul>
            {r.results.filter((x) => !x.correct).map((x, k) => (
              <li key={k}><strong>{x.word}</strong>{x.typed ? <span className="muted"> (you typed “{x.typed}”)</span> : <span className="muted"> (skipped)</span>}</li>
            ))}
          </ul>
        </div>
      )}
      {extra}
      <div className="btn-row">
        <button className="btn btn-primary" onClick={onAgain}>Play again</button>
        <button className="btn btn-outline" onClick={onBack}>Back</button>
      </div>
    </div>
  );
}

function PracticeTab() {
  const [level, setLevel] = useState(0);
  const [mode, setMode] = useState('audio');
  const [session, setSession] = useState(null); // { words }
  const [result, setResult] = useState(null);

  const start = () => {
    const pool = wordsByLevel(level);
    setResult(null);
    setSession({ words: mode === 'timed' ? shuffle(pool) : sample(pool, 10), key: Date.now() });
  };

  if (result) return <Results r={result} onAgain={start} onBack={() => { setResult(null); setSession(null); }} />;
  if (session)
    return <SpellingSession key={session.key} words={session.words} mode={mode} onFinish={setResult} onQuit={() => setSession(null)} />;

  return (
    <div className="card">
      <h3>Difficulty</h3>
      <div className="choice-grid">
        {DIFFICULTIES.map((d) => (
          <button key={d.id} className={`choice ${level === d.id ? 'selected' : ''}`} onClick={() => setLevel(d.id)} aria-pressed={level === d.id}>
            <strong>{d.label}</strong>
            <span>{d.blurb}</span>
            <span className="muted">{wordsByLevel(d.id).length} words</span>
          </button>
        ))}
      </div>
      <h3>Practice mode</h3>
      <div className="choice-grid">
        {Object.entries(MODES).map(([id, m]) => (
          <button key={id} className={`choice ${mode === id ? 'selected' : ''}`} onClick={() => setMode(id)} aria-pressed={mode === id}>
            <strong>{m.label}</strong>
            <span>{m.desc}</span>
          </button>
        ))}
      </div>
      <button className="btn btn-primary btn-lg" onClick={start}>Start practice</button>
    </div>
  );
}

function DailyTab() {
  const date = todayKey();
  const p = useProgress();
  const done = p.daily[date];
  const words = useMemo(() => dailyWords(date, 5), [date]);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState(null);

  const finish = (r) => {
    setResult(r);
    setRunning(false);
    recordDaily(date, r.correct, r.total);
    notify(`Daily challenge complete: ${r.correct}/${r.total}`, 'success', '📅');
  };

  if (running) return <SpellingSession words={words} mode="visual" title="Daily Spelling Challenge" onFinish={finish} onQuit={() => setRunning(false)} />;
  if (result) return <Results r={result} onAgain={() => { setResult(null); setRunning(true); }} onBack={() => setResult(null)} />;

  return (
    <div className="card center">
      <h2>📅 Daily Spelling Challenge</h2>
      <p className="muted">Five new words every day, the same for everyone. Come back tomorrow for a new set.</p>
      {done ? (
        <>
          <p className="big-number">{done.correct}/{done.total}</p>
          <p className="success-text">You completed today’s challenge!</p>
          <button className="btn btn-outline" onClick={() => setRunning(true)}>Try again for practice</button>
        </>
      ) : (
        <button className="btn btn-primary btn-lg" onClick={() => setRunning(true)}>Start today’s challenge</button>
      )}
    </div>
  );
}

export default function SpellingPractice() {
  const loc = useLocation();
  const [tab, setTab] = useState(loc.state?.tab || 'practice');
  const p = useProgress();
  const s = p.spelling;
  return (
    <div className="container page">
      <div className="page-head">
        <h1>Spelling Practice</h1>
        <p className="muted">Listen, read and type. Build accuracy across more than 500 words.</p>
      </div>
      <div className="tabs" role="tablist">
        {TABS.map(([id, label]) => (
          <button key={id} role="tab" aria-selected={tab === id} className={`tab ${tab === id ? 'active' : ''}`} onClick={() => setTab(id)}>{label}</button>
        ))}
      </div>
      <div className="two-col">
        <div>
          {tab === 'practice' && <PracticeTab />}
          {tab === 'daily' && <DailyTab />}
          {tab === 'quiz' && <SpellingQuiz />}
          {tab === 'search' && <WordSearch />}
        </div>
        <aside className="card">
          <h3>Your spelling</h3>
          <Donut correct={s.correct} incorrect={s.incorrect} />
          <ul className="kv">
            <li><span>Attempted</span><strong>{s.attempted}</strong></li>
            <li><span>Total score</span><strong>{s.score}</strong></li>
            <li><span>Best round</span><strong>{s.bestScore}</strong></li>
          </ul>
        </aside>
      </div>
    </div>
  );
}
