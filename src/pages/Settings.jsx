import { useEffect, useState } from 'react';
import { setSetting, useSettings } from '../utils/settings.js';
import { getVoices, speak, speechSupported } from '../utils/sound.js';
import { resetProgress } from '../utils/progressTracker.js';
import { notify } from '../utils/notify.js';

function Toggle({ id, label, desc, checked, onChange }) {
  return (
    <label className="setting" htmlFor={id}>
      <span><strong>{label}</strong><span className="muted block">{desc}</span></span>
      <input id={id} type="checkbox" role="switch" className="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

export default function Settings() {
  const s = useSettings();
  const [voices, setVoices] = useState(getVoices());
  const [confirm, setConfirm] = useState(false);

  useEffect(() => {
    if (!speechSupported()) return undefined;
    const upd = () => setVoices(getVoices());
    window.speechSynthesis.addEventListener?.('voiceschanged', upd);
    return () => window.speechSynthesis.removeEventListener?.('voiceschanged', upd);
  }, []);

  return (
    <div className="container page narrow">
      <div className="page-head"><h1>Settings</h1><p className="muted">Accessibility, sound and data options.</p></div>

      <section className="card">
        <h3>Sound & speech</h3>
        <Toggle id="s1" label="Keyboard sound effects" desc="Click sounds while typing and feedback tones." checked={s.sound} onChange={(v) => setSetting('sound', v)} />
        <Toggle id="s2" label="Text-to-speech" desc="Pronounce words aloud in spelling practice." checked={s.speech} onChange={(v) => setSetting('speech', v)} />
        {speechSupported() ? (
          <>
            <label className="label" htmlFor="rate">Speech speed: {s.speechRate.toFixed(1)}×</label>
            <input id="rate" type="range" min="0.5" max="1.4" step="0.1" value={s.speechRate} onChange={(e) => setSetting('speechRate', Number(e.target.value))} />
            {voices.length > 0 && (
              <>
                <label className="label" htmlFor="voice">Voice</label>
                <select id="voice" className="input" value={s.voiceURI} onChange={(e) => setSetting('voiceURI', e.target.value)}>
                  <option value="">Default</option>
                  {voices.map((v) => <option key={v.voiceURI} value={v.voiceURI}>{v.name} ({v.lang})</option>)}
                </select>
              </>
            )}
            <button className="btn btn-outline" onClick={() => speak('Welcome to TypeMaster. Practice makes perfect.')}>Test voice</button>
          </>
        ) : <p className="notice">Text-to-speech isn’t supported in this browser.</p>}
      </section>

      <section className="card">
        <h3>Accessibility</h3>
        <label className="label" htmlFor="fs">Text size</label>
        <select id="fs" className="input" value={s.fontScale} onChange={(e) => setSetting('fontScale', Number(e.target.value))}>
          <option value={0.9}>Small</option><option value={1}>Normal</option><option value={1.15}>Large</option><option value={1.3}>Extra large</option>
        </select>
        <Toggle id="a1" label="Dyslexia-friendly font" desc="Wider letter spacing and a rounded, easy-to-read font." checked={s.dyslexiaFont} onChange={(v) => setSetting('dyslexiaFont', v)} />
        <Toggle id="a2" label="High contrast" desc="Stronger colours and borders." checked={s.highContrast} onChange={(v) => setSetting('highContrast', v)} />
        <Toggle id="a3" label="Reduce motion" desc="Turn off animations and transitions." checked={s.reduceMotion} onChange={(v) => setSetting('reduceMotion', v)} />
        <Toggle id="a4" label="Show on-screen keyboard" desc="Display the virtual keyboard in typing lessons." checked={s.showKeyboard} onChange={(v) => setSetting('showKeyboard', v)} />
        <Toggle id="a5" label="Show finger colours" desc="Colour keys by the finger that presses them." checked={s.showFingers} onChange={(v) => setSetting('showFingers', v)} />
      </section>

      <section className="card danger-zone">
        <h3>Reset progress</h3>
        <p className="muted">Deletes all stats, lessons, badges and history from this browser. This cannot be undone.</p>
        {!confirm ? (
          <button className="btn btn-danger" onClick={() => setConfirm(true)}>Reset all progress…</button>
        ) : (
          <div className="btn-row">
            <strong>Are you sure?</strong>
            <button className="btn btn-danger" onClick={() => { resetProgress(); setConfirm(false); notify('Progress has been reset.', 'info'); }}>Yes, delete everything</button>
            <button className="btn btn-outline" onClick={() => setConfirm(false)}>Cancel</button>
          </div>
        )}
      </section>
    </div>
  );
}
