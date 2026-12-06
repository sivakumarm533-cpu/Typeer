import { memo, useEffect, useRef } from 'react';

/** Renders the target text with live correct/incorrect highlighting and captures typing via a hidden input. */
function TypingBox({ text, typed, onChange, disabled, autoFocus = true, windowed = false, inputRef, label = 'Typing area' }) {
  const own = useRef(null);
  const ref = inputRef || own;
  const cursor = typed.length;

  useEffect(() => {
    if (autoFocus && !disabled) ref.current?.focus();
  }, [autoFocus, disabled, ref, text]);

  const start = windowed ? Math.max(0, cursor - 90) : 0;
  const end = windowed ? Math.min(text.length, cursor + 330) : text.length;
  const chars = [];
  for (let i = start; i < end; i++) {
    const ch = text[i];
    let cls = 'tc';
    if (i < cursor) cls += typed[i] === ch ? ' ok' : ' bad';
    else if (i === cursor) cls += ' cur';
    chars.push(
      <span key={i} className={cls}>
        {ch === ' ' && i < cursor && typed[i] !== ' ' ? ' ' : ch}
      </span>
    );
  }

  return (
    <div className="typing-box" onClick={() => ref.current?.focus()}>
      <div className="typing-text" aria-hidden="true">
        {chars}
      </div>
      <textarea
        ref={ref}
        className="typing-input"
        value={typed}
        onChange={onChange}
        onPaste={(e) => e.preventDefault()}
        onDrop={(e) => e.preventDefault()}
        disabled={disabled}
        aria-label={label}
        autoCapitalize="off"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
      />
      {!disabled && typed.length === 0 && <div className="typing-hint">Click here and start typing…</div>}
    </div>
  );
}

export default memo(TypingBox);
