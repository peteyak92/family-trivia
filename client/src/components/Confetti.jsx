import React, { useEffect, useState } from 'react';

const COLORS = ['#7c3aed', '#ec4899', '#fbbf24', '#10b981', '#3b82f6', '#f97316'];
const SHAPES = ['●', '■', '▲', '★', '♦'];

export default function Confetti({ active }) {
  const [pieces, setPieces] = useState([]);

  useEffect(() => {
    if (!active) { setPieces([]); return; }
    const newPieces = Array.from({ length: 60 }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      shape: SHAPES[Math.floor(Math.random() * SHAPES.length)],
      size: 12 + Math.random() * 18,
      duration: 2 + Math.random() * 2,
      delay: Math.random() * 0.8,
    }));
    setPieces(newPieces);
    const t = setTimeout(() => setPieces([]), 4000);
    return () => clearTimeout(t);
  }, [active]);

  if (!pieces.length) return null;

  return (
    <div style={{
      position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 9999, overflow: 'hidden'
    }}>
      {pieces.map(p => (
        <span key={p.id} style={{
          position: 'absolute',
          left: `${p.x}%`,
          top: '-30px',
          color: p.color,
          fontSize: p.size,
          animation: `confettiFall ${p.duration}s ${p.delay}s ease-in forwards`,
        }}>{p.shape}</span>
      ))}
    </div>
  );
}
