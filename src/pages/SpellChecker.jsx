import { useEffect, useRef, useState } from 'react';
import { PiCheckCircle, PiCopy, PiTrash, PiPencilLine, PiWarningCircle } from 'react-icons/pi';
import { applyReplacement, checkText, LTError, MAX_CHARS, segments } from '../utils/languageTool.js';
import useLocalStorage from '../hooks/useLocalStorage.js';
import { notify } from '../utils/notify.js';
import { addTime } from '../utils/progressTracker.js';

export default function SpellChecker() {
  const [text, setText] = useLocalStorage('tm:checkerText', '');
  const [issues, setIssues] = useState(null); // null = not checked yet
  const [checkedText, setCheckedText] = useState(''); // text the issues refer to
  const [active, setActive] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const abort = useRef(null);

  useEffect(() => () => abort.current?.abort(), []);

  const reviewing = issues !== null;
  const current = reviewing ? checkedText : text;

  const run = async () => {
    setError('');
    if (!text.trim()) {
      setError('Please type or paste some text to check.');
      return;
    }
    if (text.length > MAX_CHARS) {
      setError(`Text is too long (${text.length.toLocaleString()} characters). The limit is ${MAX_CHARS.toLocaleString()}.`);
      return;
    }
    abort.current?.abort();
    const ctrl = new AbortController();
    abort.current = ctrl;
    const timeout = setTimeout(() => ctrl.abort(), 20000);
    setLoading(true);
    const t0 = Date.now();
    try {
      const found = await checkText(text, { signal: ctrl.signal });
      setIssues(found);
      setCheckedText(text);
      setActive(found[0]?.id ?? null);
      addTime((Date.now() - t0) / 1000);
      if (!found.length) notify('No issues found. Nice writing!', 'success', '✅');
    } catch (e) {
      if (e.name === 'AbortError') setError('The request timed out. Please try again.');
      else setError(e instanceof LTError ? e.message : 'Something went wrong while checking your text.');
    } finally {
      clearTimeout(timeout);
      setLoading(false);
    }
  };

  const replace = (id, value) => {
    const r = applyReplacement(checkedText, issues, id, value);
    setCheckedText(r.text);
    setText(r.text);
    setIssues(r.issues);
    setActive(r.issues[0]?.id ?? null);
  };

  const fixAll = () => {
    let t = checkedText;
    let list = issues;
    for (const it of [...issues].sort((a, b) => a.offset - b.offset)) {
      const live = list.find((x) => x.id === it.id);
      if (live && live.replacements[0] !== undefined) ({ text: t, issues: list } = applyReplacement(t, list, it.id, live.replacements[0]));
    }
    setCheckedText(t);
    setText(t);
    setIssues(list);
    setActive(list[0]?.id ?? null);
    notify('Applied the top suggestion to every issue.', 'success');
  };

  const ignore = (id) => {
    const rest = issues.filter((x) => x.id !== id);
    setIssues(rest);
    setActive(rest[0]?.id ?? null);
  };

  const copy = async () => {
    const value = reviewing ? checkedText : text;
    if (!value) return notify('Nothing to copy yet.', 'info');
    try {
      await navigator.clipboard.writeText(value);
      notify('Corrected text copied to clipboard.', 'success', '📋');
    } catch {
      const ta = document.createElement('textarea');
      ta.value = value;
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand?.('copy');
      ta.remove();
      notify(ok ? 'Corrected text copied.' : 'Copy failed. Select the text and press Ctrl+C.', ok ? 'success' : 'error');
    }
  };

  const clear = () => {
    abort.current?.abort();
    setText('');
    setIssues(null);
    setCheckedText('');
    setError('');
    setActive(null);
  };

  const edit = () => {
    setIssues(null);
    setActive(null);
  };

  const spelling = issues?.filter((i) => i.kind === 'spelling').length ?? 0;
  const grammar = (issues?.length ?? 0) - spelling;
  const activeIssue = issues?.find((i) => i.id === active);

  return (
    <div className="container page">
      <div className="page-head"><h1>Spell & Grammar Checker</h1><p className="muted">Powered by LanguageTool. Your text is sent to the LanguageTool service only when you press Check.</p></div>
      <div className="checker">
        <div className="card">
          {!reviewing ? (
            <textarea
              className="input editor"
              value={text}
              onChange={(e) => { setText(e.target.value); setError(''); }}
              placeholder="Type or paste your text here, for example: I recieve alot of emails everyday."
              aria-label="Text to check"
              spellCheck={false}
              rows={12}
            />
          ) : (
            <div className="editor review" aria-label="Checked text with highlighted issues">
              {issues.length === 0 && checkedText ? <p className="success-text"><PiCheckCircle /> No spelling or grammar issues found.</p> : null}
              {segments(checkedText, issues).map((s, k) =>
                s.issue ? (
                  <mark key={k} className={`err ${s.issue.kind} ${active === s.issue.id ? 'on' : ''}`} onClick={() => setActive(s.issue.id)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setActive(s.issue.id)} role="button" aria-label={`${s.issue.kind} issue: ${s.text}`}>
                    {s.text}
                  </mark>
                ) : (
                  <span key={k}>{s.text}</span>
                )
              )}
            </div>
          )}
          <div className="editor-foot">
            <span className="muted">{current.length.toLocaleString()} characters · {current.trim() ? current.trim().split(/\s+/).length : 0} words</span>
          </div>
          {error && <div className="alert error" role="alert"><PiWarningCircle /> {error}</div>}
          <div className="btn-row">
            <button className="btn btn-primary" onClick={run} disabled={loading}>{loading ? <><span className="spinner" /> Checking…</> : <><PiCheckCircle /> Check spelling</>}</button>
            {reviewing && <button className="btn btn-outline" onClick={edit}><PiPencilLine /> Edit text</button>}
            <button className="btn btn-outline" onClick={copy}><PiCopy /> Copy</button>
            <button className="btn btn-ghost" onClick={clear}><PiTrash /> Clear</button>
          </div>
        </div>

        <aside className="card">
          {!reviewing ? (
            <div className="empty-state small">
              {loading ? <><span className="spinner lg" /><p>Analysing your text…</p></> : <><p>🔎</p><p>Results appear here after you check your text.</p></>}
            </div>
          ) : (
            <>
              <div className="row-between">
                <h3>{issues.length} issue{issues.length === 1 ? '' : 's'}</h3>
                {issues.some((i) => i.replacements.length) && <button className="btn btn-outline btn-sm" onClick={fixAll}>Fix all</button>}
              </div>
              <p className="muted"><span className="dot spelling" /> {spelling} spelling · <span className="dot grammar" /> {grammar} grammar/style</p>
              {issues.length === 0 ? (
                <div className="empty-state small"><p>🎉</p><p>Your text looks great.</p></div>
              ) : (
                <>
                  {activeIssue && (
                    <div className="issue-detail">
                      <div><span className={`pill ${activeIssue.kind}`}>{activeIssue.kind === 'spelling' ? 'Spelling' : activeIssue.category}</span></div>
                      <p><strong>“{checkedText.substr(activeIssue.offset, activeIssue.length)}”</strong></p>
                      <p>{activeIssue.message}</p>
                      <div className="suggest">
                        {activeIssue.replacements.length ? activeIssue.replacements.map((r) => (
                          <button key={r} className="chip" onClick={() => replace(activeIssue.id, r)}>{r || '(remove)'}</button>
                        )) : <span className="muted">No suggestions available.</span>}
                      </div>
                      <button className="btn btn-ghost btn-sm" onClick={() => ignore(activeIssue.id)}>Ignore</button>
                    </div>
                  )}
                  <ul className="issue-list">
                    {issues.map((i) => (
                      <li key={i.id}>
                        <button className={active === i.id ? 'on' : ''} onClick={() => setActive(i.id)}>
                          <span className={`dot ${i.kind}`} /> {checkedText.substr(i.offset, i.length) || '…'}
                          <span className="muted"> → {i.replacements[0] ?? 'see note'}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
