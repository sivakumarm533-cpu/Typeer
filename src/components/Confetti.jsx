import { useMemo } from 'react';

const COLORS = ['#6c47ff', '#ff5ca8', '#ffc83d', '#2fd08a', '#38bdf8'];

/** Decorative confetti burst (CSS only). Hidden for reduced-motion users via CSS. */
export default function Confetti({ count = 40 }) {
  const bits = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        left: Math.random() * 100,
        delay: Math.random() * 0.6,
        dur: 1.8 + Math.random() * 1.4,
        rot: Math.round(Math.random() * 720 - 360),
        drift: Math.round(Math.random() * 160 - 80),
        color: COLORS[i % COLORS.length],
        round: i % 3 === 0,
      })),
    [count]
  );
  return (
    <div className="confetti" aria-hidden="true">
      {bits.map((b, i) => (
        <i key={i} className={b.round ? 'round' : ''} style={{ left: `${b.left}%`, background: b.color, animationDelay: `${b.delay}s`, animationDuration: `${b.dur}s`, '--rot': `${b.rot}deg`, '--drift': `${b.drift}px` }} />
      ))}
    </div>
  );
}
