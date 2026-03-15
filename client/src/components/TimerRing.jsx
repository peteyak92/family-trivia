import React from 'react';

const SIZE = 80;
const STROKE = 6;
const R = (SIZE - STROKE) / 2;
const CIRC = 2 * Math.PI * R;

export default function TimerRing({ timeLeft, total = 15 }) {
  const pct = timeLeft / total;
  const offset = CIRC * (1 - pct);
  const urgent = timeLeft <= 5;

  const color = urgent ? '#ef4444' : timeLeft <= 9 ? '#f97316' : '#10b981';

  return (
    <div className={`timer-ring${urgent ? ' urgent' : ''}`} style={{ width: SIZE, height: SIZE }}>
      <svg width={SIZE} height={SIZE}>
        <circle
          cx={SIZE / 2} cy={SIZE / 2} r={R}
          fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth={STROKE}
        />
        <circle
          cx={SIZE / 2} cy={SIZE / 2} r={R}
          fill="none" stroke={color} strokeWidth={STROKE}
          strokeDasharray={CIRC}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.9s linear, stroke 0.3s' }}
        />
      </svg>
      <span className="timer-number" style={{ color }}>{timeLeft}</span>
    </div>
  );
}
