const ENDPOINT = 'https://api.languagetool.org/v2/check';
export const MAX_CHARS = 20000;

export class LTError extends Error {}

/** Call the LanguageTool API and normalise its matches. */
export async function checkText(text, { signal, language = 'en-US' } = {}) {
  const body = new URLSearchParams({ text, language, enabledOnly: 'false' });
  let res;
  try {
    res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
      body,
      signal,
    });
  } catch (e) {
    if (e.name === 'AbortError') throw e;
    throw new LTError('Could not reach the spell-check service. Check your internet connection and try again.');
  }
  if (res.status === 429) throw new LTError('Too many requests. Please wait a moment and try again.');
  if (res.status === 413) throw new LTError('That text is too long for the service. Try a shorter passage.');
  if (!res.ok) throw new LTError(`The spell-check service returned an error (${res.status}). Please try again later.`);
  let data;
  try {
    data = await res.json();
  } catch {
    throw new LTError('The spell-check service sent an unreadable response.');
  }
  return (data.matches || []).map((m, i) => ({
    id: i,
    offset: m.offset,
    length: m.length,
    message: m.message,
    short: m.shortMessage,
    kind: m.rule?.issueType === 'misspelling' || m.rule?.category?.id === 'TYPOS' ? 'spelling' : 'grammar',
    category: m.rule?.category?.name || 'Grammar',
    replacements: (m.replacements || []).slice(0, 5).map((r) => r.value),
  }));
}

/** Replace text[offset, offset+length) and shift later issues. Returns { text, issues }. */
export function applyReplacement(text, issues, id, value) {
  const it = issues.find((x) => x.id === id);
  if (!it) return { text, issues };
  const next = text.slice(0, it.offset) + value + text.slice(it.offset + it.length);
  const delta = value.length - it.length;
  const rest = issues
    .filter((x) => x.id !== id && !(x.offset < it.offset + it.length && x.offset + x.length > it.offset))
    .map((x) => (x.offset > it.offset ? { ...x, offset: x.offset + delta } : x));
  return { text: next, issues: rest };
}

/** Split text into plain and flagged segments (non-overlapping, ordered). */
export function segments(text, issues) {
  const sorted = [...issues].sort((a, b) => a.offset - b.offset);
  const out = [];
  let pos = 0;
  for (const it of sorted) {
    if (it.offset < pos) continue;
    if (it.offset > pos) out.push({ text: text.slice(pos, it.offset) });
    out.push({ text: text.slice(it.offset, it.offset + it.length), issue: it });
    pos = it.offset + it.length;
  }
  if (pos < text.length) out.push({ text: text.slice(pos) });
  return out;
}
