import { useEffect, useState } from 'react';
import { onNotify } from '../utils/notify.js';

export default function Toasts() {
  const [items, setItems] = useState([]);
  useEffect(
    () =>
      onNotify((t) => {
        setItems((l) => [...l.slice(-3), t]);
        setTimeout(() => setItems((l) => l.filter((x) => x.id !== t.id)), 4500);
      }),
    []
  );
  return (
    <div className="toasts" role="status" aria-live="polite">
      {items.map((t) => (
        <div key={t.id} className={`toast ${t.type}`}>
          {t.icon && <span className="toast-icon">{t.icon}</span>}
          <span>{t.message}</span>
          <button className="toast-x" aria-label="Dismiss" onClick={() => setItems((l) => l.filter((x) => x.id !== t.id))}>×</button>
        </div>
      ))}
    </div>
  );
}
