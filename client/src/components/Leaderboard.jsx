import React from 'react';

const MEDALS = ['🥇', '🥈', '🥉'];
const RANK_COLORS = ['#fbbf24', '#94a3b8', '#cd7c32'];

export default function Leaderboard({ leaderboard, isFinal = false, myName = null }) {
  return (
    <div style={{ width: '100%', maxWidth: 600, margin: '0 auto' }}>
      <h2 style={{
        textAlign: 'center',
        fontSize: isFinal ? '2rem' : '1.5rem',
        fontWeight: 900,
        marginBottom: 20,
        background: 'linear-gradient(135deg, #fbbf24, #f97316)',
        WebkitBackgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
      }}>
        {isFinal ? '🏆 Final Standings 🏆' : '📊 Leaderboard'}
      </h2>

      {leaderboard.length === 0 && (
        <p style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No players yet</p>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {leaderboard.map((player, i) => {
          const isMe = player.name === myName;
          const isTop3 = i < 3;
          return (
            <div
              key={player.id || player.name}
              className="animate-fadeIn"
              style={{
                display: 'flex',
                alignItems: 'center',
                background: isMe
                  ? 'linear-gradient(135deg, rgba(124,58,237,0.4), rgba(236,72,153,0.3))'
                  : isTop3
                  ? `rgba(255,255,255,0.05)`
                  : 'rgba(255,255,255,0.03)',
                border: isMe ? '2px solid var(--purple)' : isTop3 ? `2px solid ${RANK_COLORS[i]}33` : '1px solid rgba(255,255,255,0.06)',
                borderRadius: 16,
                padding: '14px 20px',
                animationDelay: `${i * 0.08}s`,
                transform: isTop3 && isFinal ? 'scale(1.02)' : 'scale(1)',
                transition: 'transform 0.2s',
              }}
            >
              {/* Rank */}
              <div style={{
                width: 42,
                textAlign: 'center',
                fontSize: isTop3 ? '1.8rem' : '1rem',
                fontWeight: 900,
                color: isTop3 ? RANK_COLORS[i] : 'var(--text-muted)',
                flexShrink: 0,
              }}>
                {isTop3 ? MEDALS[i] : `#${i + 1}`}
              </div>

              {/* Name */}
              <div style={{ flex: 1, marginLeft: 14 }}>
                <div style={{
                  fontSize: '1.05rem',
                  fontWeight: 700,
                  color: isMe ? 'var(--purple-light)' : 'var(--text)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                }}>
                  {player.name}
                  {isMe && <span style={{ fontSize: '0.7rem', background: 'var(--purple)', padding: '2px 8px', borderRadius: 999, color: 'white' }}>YOU</span>}
                </div>
                {player.streak > 1 && (
                  <div style={{ fontSize: '0.75rem', color: '#f97316', marginTop: 2 }}>
                    🔥 {player.streak} streak
                  </div>
                )}
              </div>

              {/* Score */}
              <div style={{
                fontSize: isTop3 && isFinal ? '1.4rem' : '1.2rem',
                fontWeight: 900,
                color: isTop3 ? RANK_COLORS[i] : 'var(--text)',
                flexShrink: 0,
              }}>
                {player.score.toLocaleString()}
                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 400, marginLeft: 2 }}>pts</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
