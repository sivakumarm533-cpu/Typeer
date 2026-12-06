import { useCallback, useRef, useState } from 'react';
import { sfx } from '../utils/sound.js';

/**
 * Tracks what the user types against a target text, counting every keystroke
 * (so accuracy reflects mistakes even if they are corrected afterwards).
 */
export default function useTypingInput(text, { onFirstKey, onFinish, maxLength } = {}) {
  const [typed, setTyped] = useState('');
  const typedRef = useRef('');
  const counts = useRef({ keystrokes: 0, mistakes: 0 });
  const started = useRef(false);
  const cb = useRef({});
  cb.current = { onFirstKey, onFinish, text };

  const reset = useCallback(() => {
    typedRef.current = '';
    counts.current = { keystrokes: 0, mistakes: 0 };
    started.current = false;
    setTyped('');
  }, []);

  const limit = maxLength ?? text.length;

  const onChange = useCallback(
    (e) => {
      let value = e.target.value.replace(/\n/g, ' ');
      if (value.length > limit) value = value.slice(0, limit);
      e.target.value = value;
      const prev = typedRef.current;
      const target = cb.current.text;
      if (value.length > prev.length) {
        if (!started.current) {
          started.current = true;
          cb.current.onFirstKey?.();
        }
        let bad = false;
        for (let i = prev.length; i < value.length; i++) {
          counts.current.keystrokes++;
          if (value[i] !== target[i]) {
            counts.current.mistakes++;
            bad = true;
          }
        }
        bad ? sfx.wrong() : sfx.key();
      }
      typedRef.current = value;
      setTyped(value);
      if (limit > 0 && value.length >= limit) cb.current.onFinish?.(value);
    },
    [limit]
  );

  return { typed, onChange, reset, counts, started };
}
