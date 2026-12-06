import { Link } from 'react-router-dom';
import { PiBookOpenText, PiLightning, PiTarget, PiCheckSquare, PiPencilLine, PiGridNine, PiTimer, PiCheckCircle, PiKeyboard, PiBookOpen, PiArrowRight } from 'react-icons/pi';
import { PiFire } from 'react-icons/pi';
import VirtualKeyboard from '../components/VirtualKeyboard.jsx';
import ProgressCard from '../components/ProgressCard.jsx';
import SpeakButton from '../components/SpeakButton.jsx';
import { getStats, useProgress } from '../utils/progressTracker.js';
import { dailyWord } from '../utils/daily.js';
import { todayKey } from '../utils/dates.js';
import { sfx } from '../utils/sound.js';

const ICONS = { PiPencilLine, PiGridNine, PiTimer, PiCheckCircle, PiKeyboard, PiBookOpen };
const FEATURES = [
  ['/spelling', 'PiPencilLine', 'Spelling Practice', 'Listen, read and type over 500 words in four modes and four difficulty levels.'],
  ['/word-grid', 'PiGridNine', 'Word Grid Game', 'Find hidden words in a timed word-search puzzle with hints and scoring.'],
  ['/typing-test', 'PiTimer', 'Typing Speed Test', 'Measure gross and net WPM and accuracy with 15 second to 5 minute tests.'],
  ['/spell-checker', 'PiCheckCircle', 'Spelling Checker', 'Check spelling and grammar with LanguageTool and fix mistakes in one click.'],
  ['/typing-practice', 'PiKeyboard', 'Typing Practice', 'Learn touch typing with 8 levels, finger guides and a virtual keyboard.'],
  ['/learn', 'PiBookOpen', 'Learning Center', 'Guides on spelling rules, homophones, grammar and typing, with exercises.'],
];

export default function Home() {
  const p = useProgress();
  const st = getStats(p);
  const word = dailyWord(todayKey());

  return (
    <>
      <section className="hero">
        <div className="floaters" aria-hidden="true"><span>A</span><span>b</span><span>7</span><span>?</span><span>Z</span><span>&amp;</span></div>
        <div className="container hero-grid">
          <div>
            <span className="pill pill-hero">Free · No sign-up · Progress saved in your browser</span>
            <h1>Improve Your <span className="grad">Typing &amp; Spelling</span> Skills</h1>
            <p className="lead">Practice English spelling, play word games, improve your typing speed and become a confident writer.</p>
            <div className="btn-row">
              <Link to="/spelling" className="btn btn-primary btn-lg">Start Practicing</Link>
              <Link to="/typing-test" className="btn btn-outline btn-lg">Test Typing Speed</Link>
            </div>
          </div>
          <div className="hero-kb card">
            <p className="muted center small">Try it: press keys on your keyboard or click the keys below</p>
            <VirtualKeyboard listen showFingers onKey={() => sfx.key()} />
          </div>
        </div>
      </section>

      <section className="container section">
        <span className="eyebrow">Your progress</span>
        <h2>Your dashboard</h2>
        <div className="stat-grid">
          <ProgressCard icon={<PiBookOpenText />} label="Words practiced" value={st.totalWords.toLocaleString()} tone="indigo" />
          <ProgressCard icon={<PiFire />} label="Daily streak" value={`${st.streak} day${st.streak === 1 ? '' : 's'}`} tone="orange" />
          <ProgressCard icon={<PiLightning />} label="Best typing speed" value={st.bestWpm ? `${st.bestWpm} WPM` : '–'} tone="green" />
          <ProgressCard icon={<PiTarget />} label="Average accuracy" value={st.avgAccuracy ? `${st.avgAccuracy}%` : '–'} tone="blue" />
          <ProgressCard icon={<PiCheckSquare />} label="Completed lessons" value={`${st.lessonsDone}/${st.lessonsTotal}`} tone="pink" />
        </div>
      </section>

      <section className="container section">
        <div className="two-col even">
          <div className="card vocab">
            <span className="pill">Word of the day</span>
            <h2>{word.word}</h2>
            <p>{word.definition}</p>
            <p className="muted">“{word.example}”</p>
            <SpeakButton text={word.word} label="Hear it" />
          </div>
          <div className="card vocab">
            <span className="pill">Daily challenge</span>
            <h2>5 new words today</h2>
            <p className="muted">{p.daily[todayKey()] ? `Completed: ${p.daily[todayKey()].correct}/${p.daily[todayKey()].total}. Come back tomorrow!` : 'Test your spelling with today’s set of five words.'}</p>
            <Link to="/spelling" className="btn btn-primary" state={{ tab: 'daily' }}>{p.daily[todayKey()] ? 'Practice more' : 'Take the challenge'}</Link>
          </div>
        </div>
      </section>

      <section className="container section">
        <span className="eyebrow">Features</span>
        <h2>Everything you need to write with confidence</h2>
        <div className="card-grid">
          {FEATURES.map(([to, icon, title, desc], i) => {
            const Icon = ICONS[icon];
            return (
            <Link key={to} to={to} className={`card feature ft-${i}`}>
              <div className="feature-icon"><Icon aria-hidden="true" /></div>
              <h3>{title}</h3>
              <p className="muted">{desc}</p>
              <span className="link-arrow">Open <PiArrowRight aria-hidden="true" /></span>
            </Link>
            );
          })}
        </div>
      </section>
    </>
  );
}
