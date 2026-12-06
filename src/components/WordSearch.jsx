import { useMemo, useState } from 'react';
import { PiMagnifyingGlass } from 'react-icons/pi';
import { DIFFICULTIES, WORDS } from '../data/words.js';
import SpeakButton from './SpeakButton.jsx';

export default function WordSearch() {
  const [q, setQ] = useState('');
  const [level, setLevel] = useState('all');
  const [limit, setLimit] = useState(24);

  const matches = useMemo(() => {
    const s = q.trim().toLowerCase();
    return WORDS.filter((w) => (level === 'all' || w.level === Number(level)) && (!s || w.key.includes(s) || w.definition.toLowerCase().includes(s))).sort((a, b) => a.key.localeCompare(b.key));
  }, [q, level]);

  return (
    <div className="card">
      <div className="search-row">
        <label className="search-box">
          <PiMagnifyingGlass aria-hidden="true" />
          <input className="input" value={q} onChange={(e) => { setQ(e.target.value); setLimit(24); }} placeholder="Search words or meanings…" aria-label="Search words" />
        </label>
        <select className="input" value={level} onChange={(e) => { setLevel(e.target.value); setLimit(24); }} aria-label="Filter by difficulty">
          <option value="all">All levels</option>
          {DIFFICULTIES.map((d) => <option key={d.id} value={d.id}>{d.label}</option>)}
        </select>
      </div>
      <p className="muted">{matches.length} word{matches.length === 1 ? '' : 's'} found</p>
      {matches.length === 0 ? (
        <div className="empty-state small">No words match “{q}”. Try a shorter search.</div>
      ) : (
        <ul className="word-list">
          {matches.slice(0, limit).map((w) => (
            <li key={w.key}>
              <div className="wl-head">
                <strong>{w.word}</strong>
                <span className={`pill lv-${w.level}`}>{DIFFICULTIES[w.level].label}</span>
                <SpeakButton text={w.word} label="" className="icon-btn" />
              </div>
              <div>{w.definition}</div>
              <div className="muted">“{w.example}”</div>
            </li>
          ))}
        </ul>
      )}
      {matches.length > limit && (
        <div className="center"><button className="btn btn-outline" onClick={() => setLimit((l) => l + 24)}>Show more</button></div>
      )}
    </div>
  );
}
