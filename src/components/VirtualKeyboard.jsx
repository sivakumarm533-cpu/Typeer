import { useEffect, useMemo, useState } from 'react';
import { ROWS, FINGER_NAMES, fingerOfKey, keyInfo } from '../utils/keyboardLayout.js';

const labelFor = (n, s) => {
  if (n === 'LShift' || n === 'RShift') return 'Shift';
  if (n === ' ') return 'Space';
  if (n.length === 1 && /[a-z]/.test(n)) return n.toUpperCase();
  return n.length > 1 ? n : s; // s is the currently active (normal or shifted) symbol
};

function eventKeyId(e) {
  if (e.key === 'Shift') return e.location === 2 ? 'RShift' : 'LShift';
  if (e.key === 'CapsLock') return 'Caps';
  if (e.key === ' ') return ' ';
  if (e.key.length === 1) return keyInfo(e.key)?.id ?? null;
  return e.key; // Backspace, Enter, Tab
}

/**
 * On-screen keyboard.
 * - `nextChar`: character the user must type next (key + finger + shift side are highlighted)
 * - `listen`: also light up keys on real key presses
 * - `onKey(char)`: make keys clickable
 */
export default function VirtualKeyboard({ nextChar, showFingers = true, listen = false, onKey, className = '' }) {
  const [pressed, setPressed] = useState(() => new Set());
  const target = useMemo(() => keyInfo(nextChar), [nextChar]);

  useEffect(() => {
    if (!listen) return undefined;
    const down = (e) => {
      const id = eventKeyId(e);
      if (id) setPressed((p) => new Set(p).add(id));
    };
    const up = (e) => {
      const id = eventKeyId(e);
      if (id)
        setPressed((p) => {
          const n = new Set(p);
          n.delete(id);
          return n;
        });
    };
    const clear = () => setPressed(new Set());
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', clear);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', clear);
    };
  }, [listen]);

  const shiftOn = pressed.has('LShift') || pressed.has('RShift') || !!target?.shift;
  const activeFinger = target?.finger;

  return (
    <div className={`vk ${className}`} role="img" aria-label="Virtual keyboard">
      {ROWS.map((row, ri) => (
        <div className="vk-row" key={ri}>
          {row.map(([n, s, w = 1]) => {
            const finger = fingerOfKey(n);
            const isNext = target && (target.id === n || target.shift === n);
            const isDown = pressed.has(n);
            const cls = ['vk-key', showFingers && finger ? `f-${finger}` : '', isNext ? 'next' : '', isDown ? 'down' : '', n === ' ' ? 'space' : '']
              .filter(Boolean)
              .join(' ');
            const clickable = !!onKey && n.length === 1;
            const Tag = clickable ? 'button' : 'div';
            return (
              <Tag
                key={n}
                className={cls}
                style={{ flex: `${w} 1 0` }}
                {...(clickable ? { type: 'button', onClick: () => {
                  setPressed((p) => new Set(p).add(n));
                  setTimeout(() => setPressed((p) => { const x = new Set(p); x.delete(n); return x; }), 130);
                  onKey(shiftOn ? s : n);
                }, 'aria-label': `Key ${n}`, tabIndex: -1 } : {})}
              >
                {labelFor(n, shiftOn ? s : n)}
                {(n === 'f' || n === 'j') && <i className="vk-bump" />}
              </Tag>
            );
          })}
        </div>
      ))}
      {showFingers && (
        <div className="vk-legend" aria-live="polite">
          {activeFinger ? (
            <span>
              Use your <strong>{FINGER_NAMES[activeFinger].toLowerCase()}</strong>
              {target.shift && <> and hold <strong>{target.shift === 'LShift' ? 'left' : 'right'} Shift</strong></>}
            </span>
          ) : (
            <span>Colours show which finger presses each key.</span>
          )}
        </div>
      )}
    </div>
  );
}
