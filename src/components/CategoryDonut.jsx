import { useEffect, useState } from 'react';
import { formatMoney } from '../utils/money';
import './Charts.css';

const SIZE = 220;
const STROKE = 26;
const R = (SIZE - STROKE) / 2;
const C = 2 * Math.PI * R;

// Dona de gastos por categoría. "data" viene ordenado de mayor a menor:
// [{ key, label, amount, color }]
const CategoryDonut = ({ data, total, usdNote }) => {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(id);
  }, []);

  if (!data.length || total <= 0) {
    return (
      <div className="chart-empty">
        <p>Todavía no hay gastos este mes.</p>
        <span>Cuando registren gastos, acá vas a ver en qué se va la plata.</span>
      </div>
    );
  }

  const segments = data.reduce((acc, item) => {
    const len = (C * item.amount) / total;
    const last = acc[acc.length - 1];
    acc.push({ ...item, len, offset: last ? last.offset + last.len : 0 });
    return acc;
  }, []);

  const top = data[0];
  const second = data[1];
  const topShare = Math.round((top.amount / total) * 100);
  const twoShare = second ? Math.round(((top.amount + second.amount) / total) * 100) : topShare;
  const insight = second && twoShare >= 60
    ? <><b>{top.label} y {second.label.toLowerCase()} son el {twoShare}%</b> de lo que gastaron. Si quieren ahorrar más, ahí está el mayor margen.</>
    : <><b>{top.label} es lo que más pesa</b>: el {topShare}% de lo que gastaron este mes.</>;

  return (
    <div className="donut-block">
      <div className="donut-wrap">
        <div className="donut" style={{ width: SIZE, height: SIZE }}>
          <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} role="img" aria-label="Gastos por categoría">
            <circle className="ring-track" cx={SIZE / 2} cy={SIZE / 2} r={R} fill="none" strokeWidth={STROKE} />
            {segments.map((seg) => (
              <circle
                key={seg.key}
                className="donut-seg"
                cx={SIZE / 2}
                cy={SIZE / 2}
                r={R}
                fill="none"
                stroke={seg.color}
                strokeWidth={STROKE}
                strokeDasharray={ready ? `${Math.max(seg.len - 3, 1)} ${C}` : `0 ${C}`}
                strokeDashoffset={-seg.offset}
              />
            ))}
          </svg>
          <div className="donut-center">
            <b>{formatMoney(total)}</b>
            <span>gastado este mes</span>
          </div>
        </div>

        <ul className="donut-legend">
          {data.map((item) => (
            <li key={item.key}>
              <span className="legend-dot" style={{ background: item.color }} />
              <span className="legend-name">{item.label}</span>
              <span className="legend-pct">{Math.round((item.amount / total) * 100)}%</span>
              <span className="legend-amount">{formatMoney(item.amount)}</span>
            </li>
          ))}
        </ul>
      </div>

      <p className="chart-insight">💡 {insight}</p>
      {usdNote && <p className="chart-note">Los gastos en dólares se suman cuando cargan la cotización del dólar.</p>}
    </div>
  );
};

export default CategoryDonut;
