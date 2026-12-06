import { useEffect, useRef, useState } from 'react';
import { PiPalette, PiCheck } from 'react-icons/pi';

export const STYLES = [
  { id: 'sticker', name: 'Sticker', desc: 'Playful, chunky and colourful', swatch: ['#6c47ff', '#ffc83d', '#ff5ca8'] },
  { id: 'clean', name: 'Clean', desc: 'Calm, minimal and professional', swatch: ['#4f46e5', '#0ea5e9', '#e8e7fd'] },
  { id: 'neon', name: 'Neon Terminal', desc: 'Hacker green, mono and glowing', swatch: ['#00ffa3', '#00e5ff', '#ff2bd6'] },
];

export default function ThemePicker({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => { if (!box.current?.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', esc); };
  }, [open]);

  return (
    <div className="theme-picker" ref={box}>
      <button className="icon-btn" onClick={() => setOpen((o) => !o)} aria-haspopup="true" aria-expanded={open} aria-label="Choose theme style" title="Theme style">
        <PiPalette />
      </button>
      {open && (
        <div className="theme-menu" role="radiogroup" aria-label="Theme style">
          {STYLES.map((s) => (
            <button key={s.id} role="radio" aria-checked={value === s.id} className={`theme-opt ${value === s.id ? 'on' : ''}`} onClick={() => { onChange(s.id); setOpen(false); }}>
              <span className="swatch" aria-hidden="true">{s.swatch.map((c) => <i key={c} style={{ background: c }} />)}</span>
              <span className="theme-text"><strong>{s.name}</strong><small>{s.desc}</small></span>
              {value === s.id && <PiCheck aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
