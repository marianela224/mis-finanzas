import { useEffect, useState } from 'react';
import './Charts.css';

// Anillo de progreso (0 a 100). Se anima al aparecer.
const ProgressRing = ({ percent, size = 96, stroke = 10, label }) => {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const clamped = Math.max(0, Math.min(percent, 100));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const filled = ready ? (c * clamped) / 100 : 0;

  return (
    <div className="ring" style={{ width: size, height: size }} role="img" aria-label={label || `${Math.round(clamped)}% completado`}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle className="ring-track" cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} />
        <circle
          className="ring-fill"
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${filled} ${c}`}
        />
      </svg>
      <span className="ring-value">{Math.round(clamped)}%</span>
    </div>
  );
};

export default ProgressRing;
