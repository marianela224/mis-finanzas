import { useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { formatMoney } from '../utils/money';
import './TrendChart.css';

const CHART_WIDTH = 680;
const CHART_HEIGHT = 240;
const PADDING = { top: 20, right: 16, bottom: 34, left: 54 };

const niceCeil = (value) => {
  if (value <= 0) return 100;
  const exponent = Math.floor(Math.log10(value));
  const magnitude = Math.pow(10, exponent);
  const residual = value / magnitude;
  let niceResidual;
  if (residual > 5) niceResidual = 10;
  else if (residual > 2) niceResidual = 5;
  else if (residual > 1) niceResidual = 2;
  else niceResidual = 1;
  return niceResidual * magnitude;
};

const formatCompact = (value) => {
  if (value >= 1000000) return `${(value / 1000000).toFixed(1)}M`;
  if (value >= 1000) return `${(value / 1000).toFixed(1)}k`;
  return `${Math.round(value)}`;
};

const smoothPath = (points) => {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  if (points.length === 2) return `M ${points[0].x} ${points[0].y} L ${points[1].x} ${points[1].y}`;

  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i === 0 ? i : i - 1];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2 < points.length ? i + 2 : i + 1];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return d;
};

const TrendChart = ({ data }) => {
  const svgRef = useRef(null);
  const [hoverIndex, setHoverIndex] = useState(null);
  const hasData = data && data.length > 0 && data.some(d => d.income > 0 || d.expenses > 0);

  const plotWidth = CHART_WIDTH - PADDING.left - PADDING.right;
  const plotHeight = CHART_HEIGHT - PADDING.top - PADDING.bottom;
  const baselineY = PADDING.top + plotHeight;

  const { xPositions, incomePoints, expensePoints, gridLines } = useMemo(() => {
    if (!data || data.length === 0) {
      return { xPositions: [], incomePoints: [], expensePoints: [], gridLines: [] };
    }
    const rawMax = Math.max(1, ...data.flatMap(d => [d.income, d.expenses]));
    const max = niceCeil(rawMax * 1.1);
    const xStep = data.length > 1 ? plotWidth / (data.length - 1) : 0;
    const xPos = data.map((_, i) => PADDING.left + (data.length > 1 ? i * xStep : plotWidth / 2));
    const yFor = (v) => PADDING.top + plotHeight - (v / max) * plotHeight;

    return {
      xPositions: xPos,
      incomePoints: data.map((d, i) => ({ x: xPos[i], y: yFor(d.income) })),
      expensePoints: data.map((d, i) => ({ x: xPos[i], y: yFor(d.expenses) })),
      gridLines: [0, 0.25, 0.5, 0.75, 1].map(f => ({
        y: PADDING.top + plotHeight * (1 - f),
        value: max * f
      }))
    };
  }, [data, plotWidth, plotHeight]);

  if (!hasData) {
    return (
      <div className="trend-empty">
        Todavía no hay suficientes datos para mostrar una tendencia. Cierra algunos meses o registra ingresos y gastos.
      </div>
    );
  }

  const incomeLinePath = smoothPath(incomePoints);
  const expenseLinePath = smoothPath(expensePoints);
  const incomeAreaPath = `${incomeLinePath} L ${incomePoints[incomePoints.length - 1].x} ${baselineY} L ${incomePoints[0].x} ${baselineY} Z`;
  const expenseAreaPath = `${expenseLinePath} L ${expensePoints[expensePoints.length - 1].x} ${baselineY} L ${expensePoints[0].x} ${baselineY} Z`;

  const latest = data[data.length - 1];

  const handleMove = (e) => {
    if (!svgRef.current || xPositions.length === 0) return;
    const rect = svgRef.current.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * CHART_WIDTH;
    let nearest = 0;
    let minDist = Infinity;
    xPositions.forEach((x, i) => {
      const dist = Math.abs(x - relX);
      if (dist < minDist) { minDist = dist; nearest = i; }
    });
    setHoverIndex(nearest);
  };

  const hovered = hoverIndex !== null ? data[hoverIndex] : latest;
  const hoveredX = hoverIndex !== null ? xPositions[hoverIndex] : xPositions[xPositions.length - 1];
  const tooltipPct = Math.min(88, Math.max(12, (hoveredX / CHART_WIDTH) * 100));

  return (
    <div className="trend-chart">
      <div className="trend-topbar">
        <div className="trend-legend">
          <span className="legend-item">
            <span className="legend-swatch income"></span> Ingresos
          </span>
          <span className="legend-item">
            <span className="legend-swatch expenses"></span> Gastos
          </span>
        </div>
        <div className="trend-headline">
          <div className="headline-stat">
            <span className="headline-label">Ingresos</span>
            <span className="headline-value income">{formatMoney(latest.income)}</span>
          </div>
          <div className="headline-stat">
            <span className="headline-label">Gastos</span>
            <span className="headline-value expenses">{formatMoney(latest.expenses)}</span>
          </div>
        </div>
      </div>

      <div className="trend-svg-wrap">
        <svg
          ref={svgRef}
          className="trend-svg"
          viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
          preserveAspectRatio="none"
          onMouseMove={handleMove}
          onMouseLeave={() => setHoverIndex(null)}
        >
          <defs>
            <linearGradient id="incomeGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--primary-color)" stopOpacity="0.35" />
              <stop offset="100%" stopColor="var(--primary-color)" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="expenseGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--danger)" stopOpacity="0.3" />
              <stop offset="100%" stopColor="var(--danger)" stopOpacity="0" />
            </linearGradient>
          </defs>

          {gridLines.map((g, i) => (
            <g key={i}>
              <line
                x1={PADDING.left} y1={g.y} x2={CHART_WIDTH - PADDING.right} y2={g.y}
                style={{ stroke: "rgba(var(--accent-rgb), 0.12)" }}
                strokeDasharray={i === gridLines.length - 1 ? '0' : '4 4'}
              />
              <text x={PADDING.left - 10} y={g.y + 4} textAnchor="end" fontSize="11" fill="var(--text-muted)">
                {formatCompact(g.value)}
              </text>
            </g>
          ))}

          {hoverIndex !== null && (
            <line
              x1={xPositions[hoverIndex]} y1={PADDING.top}
              x2={xPositions[hoverIndex]} y2={baselineY}
              style={{ stroke: "rgba(var(--accent-rgb), 0.3)" }} strokeWidth="1.5"
            />
          )}

          <motion.path
            d={incomeAreaPath}
            fill="url(#incomeGradient)"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.3 }}
          />
          <motion.path
            d={expenseAreaPath}
            fill="url(#expenseGradient)"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.3 }}
          />

          <motion.path
            d={incomeLinePath}
            fill="none"
            stroke="var(--primary-color)"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.1, ease: 'easeInOut' }}
          />
          <motion.path
            d={expenseLinePath}
            fill="none"
            stroke="var(--danger)"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.1, ease: 'easeInOut', delay: 0.1 }}
          />

          {incomePoints.map((p, i) => (
            <motion.circle
              key={`inc-${i}`}
              cx={p.x} cy={p.y}
              r={hoverIndex === i ? 6 : 4}
              fill="var(--bg-main)"
              stroke="var(--primary-color)"
              strokeWidth="2.5"
              initial={{ opacity: 0, scale: 0 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4, delay: 0.9 + i * 0.05 }}
            />
          ))}
          {expensePoints.map((p, i) => (
            <motion.circle
              key={`exp-${i}`}
              cx={p.x} cy={p.y}
              r={hoverIndex === i ? 6 : 4}
              fill="var(--bg-main)"
              stroke="var(--danger)"
              strokeWidth="2.5"
              initial={{ opacity: 0, scale: 0 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4, delay: 1 + i * 0.05 }}
            />
          ))}

          {data.map((d, i) => (
            <text
              key={i}
              x={xPositions[i]}
              y={CHART_HEIGHT - 8}
              textAnchor="middle"
              fontSize="12"
              fontWeight={d.isCurrent ? '700' : '500'}
              fill={hoverIndex === i ? 'var(--primary-dark)' : 'var(--text-muted)'}
            >
              {d.label}
            </text>
          ))}
        </svg>

        {hoverIndex !== null && (
          <div className="trend-tooltip" style={{ left: `${tooltipPct}%` }}>
            <div className="tooltip-month">{hovered.fullLabel}</div>
            <div className="tooltip-row">
              <span className="tooltip-dot income"></span>
              <span>Ingresos</span>
              <strong>{formatMoney(hovered.income)}</strong>
            </div>
            <div className="tooltip-row">
              <span className="tooltip-dot expenses"></span>
              <span>Gastos</span>
              <strong>{formatMoney(hovered.expenses)}</strong>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TrendChart;
