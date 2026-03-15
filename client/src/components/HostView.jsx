import React, { useEffect, useState, useCallback } from 'react';
import socket from '../socket';
import Leaderboard from './Leaderboard';
import TimerRing from './TimerRing';
import Confetti from './Confetti';

const OPT_ICONS = ['🔴', '🔵', '🟢', '🟡'];
const OPT_LABELS = ['A', 'B', 'C', 'D'];
const OPT_COLORS = ['#e74c3c', '#3498db', '#2ecc71', '#f39c12'];

export default function HostView() {
  const [status, setStatus]           = useState('connecting'); // connecting|lobby|countdown|question|reveal|leaderboard|ended
  const [players, setPlayers]         = useState([]);
  const [playerUrl, setPlayerUrl]     = useState('');
  const [question, setQuestion]       = useState(null);
  const [timeLeft, setTimeLeft]       = useState(15);
  const [countdown, setCountdown]     = useState(null);
  const [reveal, setReveal]           = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [notification, setNotification]   = useState('');
  const [confetti, setConfetti]       = useState(false);
  const [error, setError]             = useState('');

  const notify = useCallback((msg, dur = 3000) => {
    setNotification(msg);
    setTimeout(() => setNotification(''), dur);
  }, []);

  useEffect(() => {
    socket.connect();
    socket.emit('host:join');

    socket.on('host:welcome', (data) => {
      setPlayerUrl(data.playerUrl);
      setPlayers(data.players || []);
      setStatus(data.status === 'lobby' ? 'lobby' : data.status);
    });

    socket.on('game:players', (list) => setPlayers(list));

    socket.on('host:playerJoined', ({ name, total }) => {
      notify(`${name} joined! (${total} players)`);
    });

    socket.on('host:playerLeft', ({ name }) => {
      notify(`${name} left the game`);
    });

    socket.on('host:error', ({ message }) => setError(message));

    socket.on('game:countdown', ({ count }) => {
      setStatus('countdown');
      setCountdown(count);
    });

    socket.on('game:question', (q) => {
      setQuestion(q);
      setTimeLeft(q.timeLeft || q.timeLimit || 15);
      setReveal(null);
      setAnsweredCount(0);
      setStatus('question');
      setCountdown(null);
    });

    socket.on('game:timer', ({ timeLeft: t }) => setTimeLeft(t));

    socket.on('host:answerUpdate', ({ answered, total }) => {
      setAnsweredCount(answered);
    });

    socket.on('game:reveal', (data) => {
      setReveal(data);
      setLeaderboard(data.leaderboard);
      setStatus('reveal');
    });

    socket.on('game:leaderboard', ({ leaderboard: lb }) => {
      setLeaderboard(lb);
      setStatus('leaderboard');
    });

    socket.on('game:ended', ({ leaderboard: lb }) => {
      setLeaderboard(lb);
      setStatus('ended');
      setConfetti(true);
      setTimeout(() => setConfetti(false), 4500);
    });

    socket.on('game:reset', () => {
      setStatus('lobby');
      setQuestion(null);
      setReveal(null);
      setLeaderboard([]);
      setAnsweredCount(0);
      setCountdown(null);
    });

    socket.on('connect', () => setStatus('lobby'));
    socket.on('disconnect', () => setStatus('connecting'));

    return () => { socket.disconnect(); };
  }, [notify]);

  const startGame  = () => { setError(''); socket.emit('host:startGame'); };
  const nextQ      = () => socket.emit('host:nextQuestion');
  const resetGame  = () => { socket.emit('host:resetGame'); };

  // ─── CONNECTING ───
  if (status === 'connecting') {
    return (
      <div style={styles.center}>
        <div className="animate-bounce" style={{ fontSize: '4rem' }}>🎮</div>
        <p style={{ marginTop: 16, color: 'var(--text-muted)' }}>Connecting to server…</p>
      </div>
    );
  }

  return (
    <div style={styles.page}>
      <Confetti active={confetti} />

      {/* Notification toast */}
      {notification && (
        <div className="animate-fadeIn" style={styles.toast}>{notification}</div>
      )}

      {/* Header */}
      <div style={styles.header}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: '2rem' }}>🎮</span>
          <div>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 900, lineHeight: 1 }} className="text-gradient">
              Family Trivia
            </h1>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 2 }}>HOST SCREEN</div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          {status !== 'lobby' && (
            <button className="btn btn-danger" style={{ padding: '8px 18px', fontSize: '0.85rem' }} onClick={resetGame}>
              ↺ Reset
            </button>
          )}
          <div style={styles.playerPill}>
            <span style={{ fontSize: '1.2rem' }}>👥</span>
            <span style={{ fontWeight: 700 }}>{players.length}</span>
          </div>
        </div>
      </div>

      {/* LOBBY */}
      {status === 'lobby' && (
        <div style={{ ...styles.section, maxWidth: 700, margin: '0 auto' }} className="animate-fadeIn">
          <div style={{ textAlign: 'center', marginBottom: 32 }}>
            <h2 style={{ fontSize: '2.5rem', fontWeight: 900 }}>Waiting for Players</h2>
            <p style={{ color: 'var(--text-muted)', marginTop: 8 }}>
              Share this link with players so they can join on their phones
            </p>
          </div>

          {/* Player URL Card */}
          <div style={styles.urlCard}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 8 }}>
              Players Join At
            </div>
            <div style={{ fontSize: '1.6rem', fontWeight: 900, color: 'var(--yellow)', wordBreak: 'break-all' }}>
              {playerUrl}
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 8 }}>
              Make sure everyone is on the same Wi-Fi network
            </div>
          </div>

          {/* Player list */}
          <div style={{ marginTop: 28 }}>
            <h3 style={{ fontSize: '1rem', color: 'var(--text-muted)', marginBottom: 12, textTransform: 'uppercase', letterSpacing: 1 }}>
              Players Joined ({players.length})
            </h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              {players.length === 0
                ? <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Waiting for players…</p>
                : players.map((p, i) => (
                    <div key={i} className="animate-popIn" style={styles.playerChip}>
                      <span style={{ fontSize: '1.2rem' }}>{['😀','🦊','🐸','🦄','🐼','🐻','🦁','🐯'][i % 8]}</span>
                      {p.name}
                    </div>
                  ))
              }
            </div>
          </div>

          {error && <div style={styles.errorBox}>{error}</div>}

          <button
            className="btn btn-primary"
            style={{ width: '100%', marginTop: 32, fontSize: '1.3rem', padding: '18px' }}
            onClick={startGame}
            disabled={players.length === 0}
          >
            🚀 Start Game ({players.length} {players.length === 1 ? 'player' : 'players'})
          </button>
        </div>
      )}

      {/* COUNTDOWN */}
      {status === 'countdown' && (
        <div style={styles.center} className="animate-fadeIn">
          <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)', letterSpacing: 3, textTransform: 'uppercase', marginBottom: 16 }}>
            Get Ready!
          </div>
          <div key={countdown} style={styles.countdownNum}>
            {countdown === 0 ? '🎉 GO!' : countdown}
          </div>
        </div>
      )}

      {/* QUESTION */}
      {status === 'question' && question && (
        <div style={{ ...styles.section, maxWidth: 800, margin: '0 auto' }} className="animate-fadeIn">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <span className="badge" style={{ background: 'var(--purple)', color: 'white' }}>
                Q {question.index + 1} / {question.total}
              </span>
              <span className="badge" style={{ background: 'rgba(255,255,255,0.1)', color: 'var(--text-muted)' }}>
                {question.category}
              </span>
            </div>
            <TimerRing timeLeft={timeLeft} total={15} />
          </div>

          <div style={styles.questionBox}>
            <p style={{ fontSize: '1.8rem', fontWeight: 800, lineHeight: 1.3, textAlign: 'center' }}>
              {question.question}
            </p>
          </div>

          <div style={styles.optionsGrid}>
            {question.options.map((opt, i) => (
              <div key={i} className={`opt-${i}`} style={styles.optionCard(i)}>
                <span style={{ fontSize: '1.5rem', fontWeight: 900, color: OPT_COLORS[i] }}>
                  {OPT_LABELS[i]}
                </span>
                <span style={{ fontSize: '1.1rem', fontWeight: 600, flex: 1, textAlign: 'center' }}>{opt}</span>
              </div>
            ))}
          </div>

          <div style={styles.answerBar}>
            <span>Answered: {answeredCount} / {players.length}</span>
            <div style={{ flex: 1, height: 6, background: 'rgba(255,255,255,0.1)', borderRadius: 3, margin: '0 16px', overflow: 'hidden' }}>
              <div style={{
                height: '100%',
                width: `${players.length > 0 ? (answeredCount / players.length) * 100 : 0}%`,
                background: 'linear-gradient(90deg, var(--teal), var(--green))',
                borderRadius: 3,
                transition: 'width 0.3s',
              }} />
            </div>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              {players.length - answeredCount} waiting
            </span>
          </div>
        </div>
      )}

      {/* REVEAL */}
      {status === 'reveal' && question && reveal && (
        <div style={{ ...styles.section, maxWidth: 800, margin: '0 auto' }} className="animate-fadeIn">
          <div style={{ textAlign: 'center', marginBottom: 24 }}>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 2 }}>Correct Answer</div>
            <div style={{ fontSize: '2.5rem', fontWeight: 900, color: '#2ecc71', marginTop: 8, animation: 'popIn 0.5s ease' }}>
              {OPT_LABELS[reveal.correctIndex]}: {question.options[reveal.correctIndex]}
            </div>
            {reveal.funFact && (
              <div style={styles.funFact}>
                <span>💡</span> {reveal.funFact}
              </div>
            )}
          </div>

          {/* Answer distribution */}
          <div style={{ marginBottom: 24 }}>
            <h3 style={{ fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: 2, color: 'var(--text-muted)', marginBottom: 12 }}>
              How everyone voted
            </h3>
            {question.options.map((opt, i) => {
              const count = reveal.answerCounts[i] || 0;
              const total = Object.values(reveal.answerCounts).reduce((a, b) => a + b, 0);
              const pct = total > 0 ? (count / total) * 100 : 0;
              const isCorrect = i === reveal.correctIndex;
              return (
                <div key={i} style={{ marginBottom: 8, display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span style={{ width: 24, fontWeight: 700, color: OPT_COLORS[i] }}>{OPT_LABELS[i]}</span>
                  <div style={{ flex: 1, height: 32, background: 'rgba(255,255,255,0.06)', borderRadius: 8, overflow: 'hidden', position: 'relative' }}>
                    <div style={{
                      height: '100%',
                      width: `${pct}%`,
                      background: isCorrect ? 'linear-gradient(90deg, #10b981, #059669)' : OPT_COLORS[i] + '55',
                      borderRadius: 8,
                      transition: 'width 0.8s ease',
                      display: 'flex', alignItems: 'center', paddingLeft: 10,
                    }}>
                      {pct > 15 && <span style={{ fontSize: '0.8rem', fontWeight: 700 }}>{count}</span>}
                    </div>
                    {isCorrect && <span style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', fontSize: '0.8rem' }}>✓ Correct</span>}
                  </div>
                  <span style={{ width: 40, textAlign: 'right', fontSize: '0.85rem', color: 'var(--text-muted)' }}>{count}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* LEADERBOARD */}
      {status === 'leaderboard' && (
        <div style={{ ...styles.section, maxWidth: 650, margin: '0 auto' }} className="animate-fadeIn">
          <Leaderboard leaderboard={leaderboard} />
          <button className="btn btn-success" style={{ width: '100%', marginTop: 28, fontSize: '1.2rem', padding: '16px' }} onClick={nextQ}>
            Next Question →
          </button>
        </div>
      )}

      {/* ENDED */}
      {status === 'ended' && (
        <div style={{ ...styles.section, maxWidth: 650, margin: '0 auto', textAlign: 'center' }} className="animate-fadeIn">
          <div style={{ fontSize: '4rem', marginBottom: 16 }}>🎊</div>
          <h2 style={{ fontSize: '2rem', fontWeight: 900, marginBottom: 8 }} className="text-gradient">Game Over!</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: 28 }}>Here are the final results</p>
          <Leaderboard leaderboard={leaderboard} isFinal />
          <button className="btn btn-primary" style={{ width: '100%', marginTop: 32, fontSize: '1.2rem', padding: '16px' }} onClick={resetGame}>
            🔄 Play Again
          </button>
        </div>
      )}
    </div>
  );
}

const styles = {
  page: {
    minHeight: '100vh',
    padding: '0 0 40px',
    background: 'radial-gradient(ellipse at top, #1a1040 0%, #0f0f1a 60%)',
  },
  center: {
    display: 'flex', flexDirection: 'column',
    alignItems: 'center', justifyContent: 'center',
    minHeight: '80vh', textAlign: 'center',
  },
  section: { padding: '20px 24px' },
  header: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    padding: '16px 24px',
    background: 'rgba(0,0,0,0.3)',
    borderBottom: '1px solid rgba(255,255,255,0.07)',
    backdropFilter: 'blur(10px)',
    position: 'sticky', top: 0, zIndex: 100,
    marginBottom: 24,
  },
  playerPill: {
    display: 'flex', alignItems: 'center', gap: 6,
    background: 'rgba(124,58,237,0.25)',
    border: '1px solid var(--purple)',
    borderRadius: 999, padding: '6px 16px',
    fontSize: '1rem',
  },
  toast: {
    position: 'fixed', top: 80, left: '50%', transform: 'translateX(-50%)',
    background: 'linear-gradient(135deg, var(--purple), var(--pink))',
    color: 'white', padding: '10px 24px', borderRadius: 999,
    fontWeight: 700, fontSize: '0.9rem', zIndex: 9998,
    boxShadow: '0 8px 24px rgba(124,58,237,0.5)',
    whiteSpace: 'nowrap',
  },
  urlCard: {
    background: 'linear-gradient(135deg, rgba(124,58,237,0.2), rgba(236,72,153,0.15))',
    border: '2px solid rgba(124,58,237,0.4)',
    borderRadius: 20, padding: '24px 28px',
    textAlign: 'center',
  },
  playerChip: {
    display: 'flex', alignItems: 'center', gap: 8,
    background: 'rgba(255,255,255,0.08)',
    border: '1px solid rgba(255,255,255,0.12)',
    borderRadius: 999, padding: '8px 18px',
    fontWeight: 600, fontSize: '0.95rem',
  },
  countdownNum: {
    fontSize: '10rem', fontWeight: 900, lineHeight: 1,
    background: 'linear-gradient(135deg, var(--yellow), var(--orange))',
    WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
    animation: 'countdown 1s ease',
  },
  questionBox: {
    background: 'rgba(255,255,255,0.05)',
    border: '1px solid rgba(255,255,255,0.1)',
    borderRadius: 20, padding: '28px 32px', marginBottom: 24,
  },
  optionsGrid: {
    display: 'grid', gridTemplateColumns: '1fr 1fr',
    gap: 12, marginBottom: 20,
  },
  optionCard: (i) => ({
    display: 'flex', alignItems: 'center', gap: 14,
    background: `${['#e74c3c','#3498db','#2ecc71','#f39c12'][i]}18`,
    border: `2px solid ${['#e74c3c','#3498db','#2ecc71','#f39c12'][i]}55`,
    borderRadius: 16, padding: '16px 18px',
  }),
  answerBar: {
    display: 'flex', alignItems: 'center',
    background: 'rgba(255,255,255,0.04)',
    borderRadius: 12, padding: '12px 16px',
    fontSize: '0.9rem', fontWeight: 600,
  },
  funFact: {
    background: 'rgba(251,191,36,0.1)',
    border: '1px solid rgba(251,191,36,0.3)',
    borderRadius: 12, padding: '12px 18px',
    color: 'var(--yellow)', fontSize: '0.95rem',
    marginTop: 14, textAlign: 'left',
    display: 'flex', gap: 10,
  },
  errorBox: {
    background: 'rgba(239,68,68,0.15)',
    border: '1px solid rgba(239,68,68,0.4)',
    borderRadius: 12, padding: '12px 18px',
    color: '#fca5a5', marginTop: 16, textAlign: 'center',
  },
};
