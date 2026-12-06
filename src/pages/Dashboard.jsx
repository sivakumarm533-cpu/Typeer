import { Link } from 'react-router-dom';
import { PiFire } from 'react-icons/pi';
import { PiBookOpenText, PiLightning, PiTarget, PiCheckSquare, PiTrendUp } from 'react-icons/pi';
import ProgressCard from '../components/ProgressCard.jsx';
import { BarChart, Donut, LineChart, EmptyChart } from '../components/Charts.jsx';
import { BADGES } from '../data/badges.js';
import { getStats, useProgress } from '../utils/progressTracker.js';
import { lastDays } from '../utils/dates.js';

const fmtDate = (t) => new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

export default function Dashboard() {
  const p = useProgress();
  const st = getStats(p);
  const days = lastDays(p.days, 7);
  const hist = p.typing.history.slice(-20);
  const missed = Object.entries(p.spelling.missed).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const earned = BADGES.filter((b) => p.badges[b.id]);
  const nothing = !p.wordsPracticed && !hist.length;

  return (
    <div className="container page">
      <div className="page-head"><h1>Your Progress</h1><p className="muted">Everything is stored in this browser. No account needed.</p></div>
      {nothing && (
        <div className="card center empty-state">
          <p className="emoji-big">📈</p>
          <h3>No activity yet</h3>
          <p className="muted">Complete a spelling round, typing test or lesson and your stats will appear here.</p>
          <div className="btn-row center-row"><Link to="/spelling" className="btn btn-primary">Practice spelling</Link><Link to="/typing-test" className="btn btn-outline">Take a typing test</Link></div>
        </div>
      )}
      <div className="stat-grid">
        <ProgressCard icon={<PiBookOpenText />} label="Words practiced" value={st.totalWords.toLocaleString()} tone="indigo" />
        <ProgressCard icon={<PiFire />} label="Day streak" value={st.streak} tone="orange" />
        <ProgressCard icon={<PiLightning />} label="Best WPM" value={st.bestWpm || '–'} tone="green" />
        <ProgressCard icon={<PiTarget />} label="Avg accuracy" value={st.avgAccuracy ? `${st.avgAccuracy}%` : '–'} tone="blue" />
        <ProgressCard icon={<PiCheckSquare />} label="Lessons done" value={`${st.lessonsDone}/${st.lessonsTotal}`} tone="pink" />
      </div>

      <div className="chart-grid">
        <section className="card"><h3>Daily practice time (minutes)</h3>
          <BarChart label="Practice minutes per day" data={days.map((d) => ({ label: d.label, value: Math.round((d.seconds / 60) * 10) / 10 }))} unit="m" />
        </section>
        <section className="card"><h3>Words practiced per day</h3>
          <BarChart label="Words per day" color="var(--accent)" data={days.map((d) => ({ label: d.label, value: d.words }))} />
        </section>
        <section className="card"><h3><PiTrendUp /> Typing speed history (net WPM)</h3>
          {hist.length ? <LineChart label="Typing speed history" data={hist.map((h) => ({ label: fmtDate(h.t), value: h.wpm }))} color="var(--success)" /> : <EmptyChart text="Take a typing test or lesson to see your speed history." />}
        </section>
        <section className="card"><h3>Typing accuracy history (%)</h3>
          {hist.length ? <LineChart label="Typing accuracy history" data={hist.map((h) => ({ label: fmtDate(h.t), value: h.acc }))} max={100} unit="%" color="var(--primary)" /> : <EmptyChart text="Your accuracy trend will appear here." />}
        </section>
        <section className="card"><h3>Spelling results</h3>
          <Donut correct={p.spelling.correct} incorrect={p.spelling.incorrect} />
        </section>
        <section className="card"><h3>Words to review</h3>
          {missed.length ? <ul className="missed">{missed.map(([w, n]) => <li key={w}><strong>{w}</strong><span className="pill warn">missed {n}×</span></li>)}</ul> : <EmptyChart text="Words you misspell will be listed here." />}
        </section>
      </div>

      <section className="card">
        <h3>Achievements ({earned.length}/{BADGES.length})</h3>
        <div className="badge-grid">
          {BADGES.map((b) => {
            const got = p.badges[b.id];
            return (
              <div key={b.id} className={`badge ${got ? 'earned' : ''}`} title={b.desc}>
                <span className="badge-icon" aria-hidden="true">{got ? b.icon : '🔒'}</span>
                <strong>{b.name}</strong>
                <span className="muted small">{b.desc}</span>
              </div>
            );
          })}
        </div>
      </section>

      {Object.keys(p.typing.best).length > 0 && (
        <section className="card"><h3>Personal bests (typing test)</h3>
          <table className="table">
            <thead><tr><th>Duration</th><th>Mode</th><th>Net WPM</th><th>Accuracy</th></tr></thead>
            <tbody>
              {Object.entries(p.typing.best).sort().map(([k, v]) => {
                const [d, m] = k.split(':');
                return <tr key={k}><td>{d >= 60 ? `${d / 60} min` : `${d} sec`}</td><td style={{ textTransform: 'capitalize' }}>{m}</td><td>{v.net}</td><td>{v.acc}%</td></tr>;
              })}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}
