// Lightweight SVG charts (no dependencies).
const W = 520;
const H = 220;
const P = { l: 36, r: 12, t: 14, b: 28 };

function niceMax(v) {
  if (v <= 10) return 10;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  return Math.ceil(v / p) * p;
}

export function EmptyChart({ text = 'No data yet. Complete an activity to see your chart.' }) {
  return <div className="empty-state small">{text}</div>;
}

export function LineChart({ data, color = 'var(--primary)', unit = '', max, label }) {
  if (!data.length) return <EmptyChart />;
  const top = max || niceMax(Math.max(...data.map((d) => d.value)));
  const iw = W - P.l - P.r;
  const ih = H - P.t - P.b;
  const x = (i) => P.l + (data.length === 1 ? iw / 2 : (i / (data.length - 1)) * iw);
  const y = (v) => P.t + ih - (v / top) * ih;
  const pts = data.map((d, i) => `${x(i)},${y(d.value)}`).join(' ');
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="chart" role="img" aria-label={label}>
      {ticks.map((t) => (
        <g key={t}>
          <line x1={P.l} x2={W - P.r} y1={y(top * t)} y2={y(top * t)} className="grid-line" />
          <text x={P.l - 6} y={y(top * t) + 4} textAnchor="end" className="axis">{Math.round(top * t)}{unit}</text>
        </g>
      ))}
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      {data.map((d, i) => (
        <g key={i}>
          <circle cx={x(i)} cy={y(d.value)} r="4" fill={color}>
            <title>{`${d.label}: ${d.value}${unit}`}</title>
          </circle>
          {(data.length <= 8 || i % Math.ceil(data.length / 8) === 0) && (
            <text x={x(i)} y={H - 8} textAnchor="middle" className="axis">{d.label}</text>
          )}
        </g>
      ))}
    </svg>
  );
}

export function BarChart({ data, color = 'var(--primary)', unit = '', label }) {
  const top = niceMax(Math.max(1, ...data.map((d) => d.value)));
  const iw = W - P.l - P.r;
  const ih = H - P.t - P.b;
  const bw = (iw / data.length) * 0.6;
  const y = (v) => P.t + ih - (v / top) * ih;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="chart" role="img" aria-label={label}>
      {[0, 0.5, 1].map((t) => (
        <g key={t}>
          <line x1={P.l} x2={W - P.r} y1={y(top * t)} y2={y(top * t)} className="grid-line" />
          <text x={P.l - 6} y={y(top * t) + 4} textAnchor="end" className="axis">{Math.round(top * t)}{unit}</text>
        </g>
      ))}
      {data.map((d, i) => {
        const cx = P.l + (i + 0.5) * (iw / data.length);
        return (
          <g key={i}>
            <rect x={cx - bw / 2} y={y(d.value)} width={bw} height={Math.max(0, P.t + ih - y(d.value))} rx="4" fill={color}>
              <title>{`${d.label}: ${d.value}${unit}`}</title>
            </rect>
            <text x={cx} y={H - 8} textAnchor="middle" className="axis">{d.label}</text>
          </g>
        );
      })}
    </svg>
  );
}

export function Donut({ correct, incorrect }) {
  const total = correct + incorrect;
  if (!total) return <EmptyChart text="No spelling answers yet." />;
  const r = 60;
  const c = 2 * Math.PI * r;
  const pct = correct / total;
  return (
    <div className="donut-wrap">
      <svg viewBox="0 0 160 160" className="donut" role="img" aria-label={`${Math.round(pct * 100)} percent correct`}>
        <circle cx="80" cy="80" r={r} fill="none" stroke="var(--danger)" strokeWidth="20" />
        <circle cx="80" cy="80" r={r} fill="none" stroke="var(--success)" strokeWidth="20" strokeDasharray={`${c * pct} ${c}`} transform="rotate(-90 80 80)" />
        <text x="80" y="86" textAnchor="middle" className="donut-text">{Math.round(pct * 100)}%</text>
      </svg>
      <ul className="legend">
        <li><i style={{ background: 'var(--success)' }} /> Correct: {correct}</li>
        <li><i style={{ background: 'var(--danger)' }} /> Incorrect: {incorrect}</li>
      </ul>
    </div>
  );
}
