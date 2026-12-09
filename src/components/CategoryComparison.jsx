import { formatMoney } from '../utils/money';
import './Charts.css';

// Compara lo que va del mes contra el mes anterior, categoría por categoría.
// "rows": [{ key, label, cur, prev }]
const CategoryComparison = ({ rows, prevLabel }) => {
  if (!prevLabel) {
    return (
      <div className="chart-empty">
        <p>Todavía no hay un mes anterior para comparar.</p>
        <span>Cuando cierren este mes, desde el próximo vas a ver cómo va cada categoría.</span>
      </div>
    );
  }

  if (!rows.length) {
    return (
      <div className="chart-empty">
        <p>Sin datos para comparar.</p>
        <span>El mes cerrado ({prevLabel}) no guardó gastos por categoría.</span>
      </div>
    );
  }

  const max = Math.max(...rows.flatMap((r) => [r.cur, r.prev]), 1);

  return (
    <div className="compare-block">
      <div className="compare-keys">
        <span><i className="key-prev" />{prevLabel}</span>
        <span><i className="key-cur" />Este mes</span>
      </div>

      <div className="compare-rows">
        {rows.map((row) => {
          let tone = 'eq';
          let text = '=';
          if (row.prev > 0) {
            const pct = Math.round(((row.cur - row.prev) / row.prev) * 100);
            if (pct > 0) { tone = 'up'; text = `▲ ${pct}%`; }
            else if (pct < 0) { tone = 'down'; text = `▼ ${Math.abs(pct)}%`; }
            else { text = '= igual'; }
          } else if (row.cur > 0) {
            tone = 'up';
            text = 'nuevo';
          }

          return (
            <div key={row.key} className="compare-row">
              <div className="compare-name">{row.label}</div>
              <div className="compare-bars" title={`${prevLabel}: ${formatMoney(row.prev)} · Este mes: ${formatMoney(row.cur)}`}>
                <div className="bar bar-prev" style={{ width: `${(row.prev / max) * 100}%` }} />
                <div className="bar bar-cur" style={{ width: `${(row.cur / max) * 100}%` }} />
              </div>
              <span className={`delta delta-${tone}`}>{text}</span>
            </div>
          );
        })}
      </div>

      <p className="chart-note">El mes actual todavía no terminó, así que es normal que vaya por debajo.</p>
    </div>
  );
};

export default CategoryComparison;
