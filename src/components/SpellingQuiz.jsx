import { useMemo, useState } from 'react';
import { WORDS } from '../data/words.js';
import { makeMisspellings } from '../utils/spellingValidator.js';
import { sample, shuffle } from '../utils/random.js';
import { recordQuizAnswer, addTime } from '../utils/progressTracker.js';
import { sfx } from '../utils/sound.js';

const QUIZ_LEN = 8;

function buildQuiz() {
  return sample(WORDS.filter((w) => w.word.length >= 5), QUIZ_LEN).map((w) => {
    const wrong = makeMisspellings(w.word, 2, Math.floor(Math.random() * 1e9));
    return { ...w, options: shuffle([w.word.toLowerCase(), ...wrong]) };
  });
}

export default function SpellingQuiz() {
  const [round, setRound] = useState(0);
  const quiz = useMemo(buildQuiz, [round]);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState(null);
  const [score, setScore] = useState(0);
  const [start, setStart] = useState(Date.now());

  const q = quiz[i];
  const done = i >= quiz.length;

  const pick = (opt) => {
    if (picked) return;
    const ok = opt === q.word.toLowerCase();
    setPicked(opt);
    if (ok) setScore((s) => s + 1);
    ok ? sfx.success() : sfx.fail();
    recordQuizAnswer(ok);
  };
  const next = () => {
    if (i + 1 >= quiz.length) addTime((Date.now() - start) / 1000);
    setI(i + 1);
    setPicked(null);
  };
  const again = () => {
    setRound((r) => r + 1);
    setI(0);
    setScore(0);
    setPicked(null);
    setStart(Date.now());
  };

  if (done)
    return (
      <div className="card center">
        <h3>Quiz complete</h3>
        <p className="big-number">{score} / {quiz.length}</p>
        <p className="muted">{score === quiz.length ? 'Perfect! 🎉' : 'Review the words you missed in Spelling Practice.'}</p>
        <button className="btn btn-primary" onClick={again}>New quiz</button>
      </div>
    );

  return (
    <div className="card">
      <div className="session-head">
        <strong>Which spelling is correct?</strong>
        <span className="pill">{i + 1} / {quiz.length} · Score {score}</span>
      </div>
      <p className="def-text">Meaning: {q.definition}</p>
      <div className="options" role="group" aria-label="Spelling options">
        {q.options.map((opt) => {
          const correct = opt === q.word.toLowerCase();
          const cls = picked ? (correct ? 'opt right' : opt === picked ? 'opt wrong' : 'opt') : 'opt';
          return (
            <button key={opt} className={cls} onClick={() => pick(opt)} disabled={!!picked}>
              {opt}
            </button>
          );
        })}
      </div>
      {picked && (
        <div className="row-end">
          <p className="muted">Example: “{q.example}”</p>
          <button className="btn btn-primary" onClick={next} autoFocus>{i + 1 >= quiz.length ? 'See results' : 'Next'}</button>
        </div>
      )}
    </div>
  );
}
