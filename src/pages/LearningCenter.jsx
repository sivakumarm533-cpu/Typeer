import { useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { PiArrowLeft, PiTimer } from 'react-icons/pi';
import { ARTICLES, CATEGORIES } from '../data/articles.js';
import { sfx } from '../utils/sound.js';

function Exercise({ ex, n }) {
  const [picked, setPicked] = useState(null);
  const done = picked !== null;
  return (
    <div className="exercise">
      <p><strong>{n}.</strong> {ex.q}</p>
      <div className="options">
        {ex.options.map((o, i) => {
          const cls = done ? (i === ex.answer ? 'opt right' : i === picked ? 'opt wrong' : 'opt') : 'opt';
          return <button key={i} className={cls} disabled={done} onClick={() => { setPicked(i); i === ex.answer ? sfx.success() : sfx.fail(); }}>{o}</button>;
        })}
      </div>
      {done && <p className={picked === ex.answer ? 'success-text' : 'danger-text'} role="status">{picked === ex.answer ? 'Correct! ' : 'Not quite. '}{ex.why}</p>}
    </div>
  );
}

function Article({ article }) {
  const [round, setRound] = useState(0);
  return (
    <article className="container page narrow article">
      <Link to="/learn" className="back-link"><PiArrowLeft /> All guides</Link>
      <span className="pill">{article.category}</span>
      <h1>{article.icon} {article.title}</h1>
      <p className="muted"><PiTimer /> {article.minutes} min read</p>
      <p className="lead">{article.description}</p>
      {article.content.map((p, i) => <p key={i}>{p}</p>)}
      <h2>Examples</h2>
      <ul className="examples">{article.examples.map((e, i) => <li key={i}>{e}</li>)}</ul>
      <h2>Practice exercises</h2>
      <div className="card" key={round}>
        {article.exercises.map((ex, i) => <Exercise key={i} ex={ex} n={i + 1} />)}
      </div>
      <button className="btn btn-outline" onClick={() => setRound((r) => r + 1)}>Reset exercises</button>
    </article>
  );
}

export default function LearningCenter() {
  const { id } = useParams();
  const nav = useNavigate();
  const [cat, setCat] = useState('All');
  const [q, setQ] = useState('');

  if (id) {
    const a = ARTICLES.find((x) => x.id === id);
    if (!a)
      return (
        <div className="container page center">
          <div className="empty-state"><h2>Guide not found</h2><p className="muted">That guide doesn’t exist.</p><button className="btn btn-primary" onClick={() => nav('/learn')}>Browse guides</button></div>
        </div>
      );
    return <Article article={a} />;
  }

  const s = q.trim().toLowerCase();
  const list = ARTICLES.filter((a) => (cat === 'All' || a.category === cat) && (!s || `${a.title} ${a.description}`.toLowerCase().includes(s)));

  return (
    <div className="container page">
      <div className="page-head"><h1>Learning Center</h1><p className="muted">Short guides with examples and practice exercises.</p></div>
      <div className="card controls">
        <input className="input" placeholder="Search guides…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search guides" />
        <div className="control-group">
          {['All', ...CATEGORIES].map((c) => <button key={c} className={`chip ${cat === c ? 'active' : ''}`} onClick={() => setCat(c)} aria-pressed={cat === c}>{c}</button>)}
        </div>
      </div>
      {list.length === 0 ? (
        <div className="empty-state"><p>📭</p><p>No guides match your search.</p><button className="btn btn-outline" onClick={() => { setQ(''); setCat('All'); }}>Clear filters</button></div>
      ) : (
        <div className="card-grid">
          {list.map((a) => (
            <Link key={a.id} to={`/learn/${a.id}`} className="card feature learn-card">
              <div className="feature-icon">{a.icon}</div>
              <span className="pill">{a.category}</span>
              <h3>{a.title}</h3>
              <p className="muted">{a.description}</p>
              <span className="muted small"><PiTimer /> {a.minutes} min · {a.exercises.length} exercises</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
