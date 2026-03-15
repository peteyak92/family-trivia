import React, { useEffect, useState, useRef } from 'react';
import socket from '../socket';
import Leaderboard from './Leaderboard';
import TimerRing from './TimerRing';
import Confetti from './Confetti';

const OPT_LABELS   = ['A', 'B', 'C', 'D'];
const OPT_COLORS   = ['#e74c3c', '#3498db', '#2ecc71', '#f39c12'];
const OPT_DARK     = ['#7f1d1d', '#1e3a5f', '#064e3b', '#78350f'];
const OPT_EMOJIS   = ['🔴', '🔵', '🟢', '🟡'];
const PLAYER_EMOJIS = ['😀','🦊','🐸','🦄','🐼','🐻','🦁','🐯','🐶','🐱','🐧','🦋'];

export default function PlayerView() {
  const [screen, setScreen]   = useState('join'); // join|lobby|countdown|question|answered|reveal|leaderboard|ended
  const [name, setName]       = useState('');
  const [myName, setMyName]   = useState('');
  const [question, setQuestion] = useState(null);
  const [timeLeft, setTimeLeft] = useState(15);
  const [selected, setSelected] = useState(null);
  const [result, setResult]   = useState(null);  // { correct, points, streak }
  const [reveal, setReveal]   = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [players, setPlayers] = useState([]);
  const [countdown, setCountdown] = useState(null);
  const [confetti, setConfetti] = useState(false);
  const [emoji] = useState(() => PLAYER_EMOJIS[Math.floor(Math.random() * PLAYER_EMOJIS.length)]);
  const [shake, setShake]     = useState(false);
  const nameRef = useRef(null);

  useEffect(() => {
    socket.connect();

    socket.on('player:joined', ({ name: n }) => {
      setMyName(n);
      setScreen('lobby');
    });

    socket.on('game:players', (list) => setPlayers(list));

    socket.on('game:countdown', ({ count }) => {
      setScreen('countdown');
      setCountdown(count);
    });

    socket.on('game:question', (q) => {
      setQuestion(q);
      setTimeLeft(q.timeLeft || q.timeLimit || 15);
      setSelected(null);
      setResult(null);
      setReveal(null);
      setScreen('question');
    });

    socket.on('game:timer', ({ timeLeft: t }) => setTimeLeft(t));

    socket.on('player:answerResult', (res) => {
      setResult(res);
      setScreen('answered');
    });

    socket.on('game:reveal', (data) => {
      setReveal(data);
      setScreen('reveal');
    });

    socket.on('game:leaderboard', ({ leaderboard: lb }) => {
      setLeaderboard(lb);
      setScreen('leaderboard');
    });

    socket.on('game:ended', ({ leaderboard: lb }) => {
      setLeaderboard(lb);
      setScreen('ended');
      setConfetti(true);
      setTimeout(() => setConfetti(false), 4500);
    });

    socket.on('game:reset', () => {
      setScreen('lobby');
      setQuestion(null);
      setReveal(null);
      setResult(null);
      setSelected(null);
      setLeaderboard([]);
    });

    return () => { socket.disconnect(); };
  }, []);

  const join = () => {
    const n = name.trim();
    if (!n) { setShake(true); setTimeout(() => setShake(false), 400); return; }
    socket.emit('player:join', { name: n });
  };

  const submitAnswer = (i) => {
    if (selected !== null) return;
    setSelected(i);
    socket.emit('player:answer', { answerIndex: i });
  };

  const handleKeyDown = (e) => { if (e.key === 'Enter') join(); };

  // ─── JOIN ───
  if (screen === 'join') {
    return (
      <div style={styles.page}>
        <div style={styles.centerFull} className="animate-fadeIn">
          <div style={{ fontSize: '4rem', marginBottom: 8 }} className="animate-bounce">🎮</div>
          <h1 style={styles.title} className="text-gradient">Family Trivia!</h1>
          <p style={styles.subtitle}>Enter your name to join the fun</p>

          <div style={{ width: '100%', maxWidth: 320, marginTop: 32 }}>
            <input
              ref={nameRef}
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Your name"
              maxLength={20}
              autoFocus
              className={shake ? 'animate-shake' : ''}
              style={styles.nameInput}
            />
            <button
              className="btn btn-primary"
              style={{ width: '100%', marginTop: 16, fontSize: '1.2rem', padding: '16px' }}
              onClick={join}
            >
              Join Game 🎉
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ─── LOBBY ───
  if (screen === 'lobby') {
    return (
      <div style={styles.page}>
        <div style={styles.centerFull} className="animate-fadeIn">
          <div style={{ fontSize: '3rem', marginBottom: 4 }}>{emoji}</div>
          <h2 style={{ fontSize: '1.8rem', fontWeight: 900 }}>{myName}</h2>
          <p style={{ color: 'var(--text-muted)', marginTop: 8 }}>You're in! Waiting for the host to start…</p>

          <div style={styles.waitingCard}>
            <div className="animate-pulse" style={{ fontSize: '3rem' }}>⏳</div>
            <p style={{ marginTop: 16, fontWeight: 700, fontSize: '1.1rem' }}>
              {players.length} {players.length === 1 ? 'player' : 'players'} ready
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginTop: 16 }}>
              {players.map((p, i) => (
                <div key={i} style={styles.playerPill(p.name === myName)}>
                  {p.name === myName ? '⭐ ' : ''}{p.name}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ─── COUNTDOWN ───
  if (screen === 'countdown') {
    return (
      <div style={styles.page}>
        <div style={styles.centerFull}>
          <p style={{ color: 'var(--text-muted)', fontSize: '1rem', letterSpacing: 3, textTransform: 'uppercase', marginBottom: 16 }}>
            Get Ready!
          </p>
          <div key={countdown} style={styles.countdownNum}>
            {countdown === 0 ? '🎉' : countdown}
          </div>
          <p style={{ marginTop: 16, fontWeight: 700, color: 'var(--yellow)' }}>
            {countdown === 0 ? "LET'S GO!" : 'Starting soon…'}
          </p>
        </div>
      </div>
    );
  }

  // ─── QUESTION ───
  if (screen === 'question' && question) {
    return (
      <div style={styles.page}>
        <div style={styles.questionHeader}>
          <div style={{ display: 'flex', gap: 8 }}>
            <span style={styles.badge}>{question.category}</span>
            <span style={{ ...styles.badge, background: 'rgba(255,255,255,0.1)' }}>
              Q{question.index + 1}/{question.total}
            </span>
          </div>
          <TimerRing timeLeft={timeLeft} total={15} />
        </div>

        <div style={styles.questionText}>
          <p style={{ fontSize: '1.35rem', fontWeight: 800, lineHeight: 1.4, textAlign: 'center' }}>
            {question.question}
          </p>
        </div>

        <div style={styles.optionsList}>
          {question.options.map((opt, i) => (
            <button
              key={i}
              onClick={() => submitAnswer(i)}
              disabled={selected !== null}
              style={styles.optionBtn(i, selected === i)}
              className="animate-fadeIn"
            >
              <span style={styles.optLabel(i)}>{OPT_LABELS[i]}</span>
              <span style={{ flex: 1, textAlign: 'center', fontSize: '1rem', fontWeight: 700, paddingRight: 36 }}>
                {opt}
              </span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // ─── ANSWERED ───
  if (screen === 'answered' && result !== null) {
    return (
      <div style={styles.page}>
        <Confetti active={result.correct} />
        <div style={styles.centerFull} className="animate-fadeIn">
          {result.correct ? (
            <>
              <div style={{ fontSize: '5rem' }} className="animate-popIn">🎯</div>
              <h2 style={{ fontSize: '2rem', fontWeight: 900, color: '#10b981', marginTop: 16 }}>Correct!</h2>
              <div style={styles.pointsBadge}>+{result.points} pts</div>
              {result.streak > 1 && (
                <div style={styles.streakBadge}>🔥 {result.streak} in a row!</div>
              )}
            </>
          ) : (
            <>
              <div style={{ fontSize: '5rem' }} className="animate-popIn">😬</div>
              <h2 style={{ fontSize: '2rem', fontWeight: 900, color: '#ef4444', marginTop: 16 }}>Not quite!</h2>
              <p style={{ color: 'var(--text-muted)', marginTop: 8 }}>Better luck next question!</p>
            </>
          )}
          <p style={{ color: 'var(--text-muted)', marginTop: 32, fontSize: '0.9rem', animation: 'pulse 1.5s ease infinite' }}>
            Waiting for others…
          </p>
        </div>
      </div>
    );
  }

  // ─── REVEAL ───
  if (screen === 'reveal' && question && reveal) {
    const myAnswer = selected;
    const isCorrect = myAnswer === reveal.correctIndex;
    return (
      <div style={styles.page}>
        <div style={{ padding: 24 }} className="animate-fadeIn">
          <div style={{ textAlign: 'center', marginBottom: 24 }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 2 }}>
              Correct Answer
            </div>
            <div style={{ fontSize: '1.8rem', fontWeight: 900, color: '#10b981', marginTop: 8 }}>
              {OPT_LABELS[reveal.correctIndex]}: {question.options[reveal.correctIndex]}
            </div>
          </div>

          <div style={styles.optionsRevealList}>
            {question.options.map((opt, i) => {
              const isCorrOpt = i === reveal.correctIndex;
              const isMyOpt   = i === myAnswer;
              return (
                <div key={i} style={styles.optReveal(i, isCorrOpt, isMyOpt)}>
                  <span style={{ fontWeight: 900, fontSize: '1rem', color: OPT_COLORS[i] }}>{OPT_LABELS[i]}</span>
                  <span style={{ flex: 1, fontSize: '0.95rem', fontWeight: 600 }}>{opt}</span>
                  {isCorrOpt && <span>✅</span>}
                  {isMyOpt && !isCorrOpt && <span>❌</span>}
                </div>
              );
            })}
          </div>

          {reveal.funFact && (
            <div style={styles.funFact}>
              <span>💡</span>
              <span>{reveal.funFact}</span>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ─── LEADERBOARD ───
  if (screen === 'leaderboard') {
    return (
      <div style={{ ...styles.page, padding: 20 }} className="animate-fadeIn">
        <Leaderboard leaderboard={leaderboard} myName={myName} />
        <p style={{ textAlign: 'center', marginTop: 24, color: 'var(--text-muted)', fontSize: '0.9rem', animation: 'pulse 1.5s ease infinite' }}>
          Waiting for host to continue…
        </p>
      </div>
    );
  }

  // ─── ENDED ───
  if (screen === 'ended') {
    const myRank = leaderboard.findIndex(p => p.name === myName) + 1;
    const myScore = leaderboard.find(p => p.name === myName)?.score || 0;
    return (
      <div style={{ ...styles.page, padding: 20 }}>
        <Confetti active={confetti} />
        <div style={{ textAlign: 'center', marginBottom: 24 }} className="animate-fadeIn">
          <div style={{ fontSize: '4rem' }}>🎊</div>
          <h2 style={{ fontSize: '2rem', fontWeight: 900 }} className="text-gradient">Game Over!</h2>
          {myRank > 0 && (
            <div style={{ marginTop: 12 }}>
              <span style={{ fontSize: '1rem', color: 'var(--text-muted)' }}>
                You finished #{myRank} with {myScore.toLocaleString()} pts {myRank === 1 ? '🏆' : myRank === 2 ? '🥈' : myRank === 3 ? '🥉' : ''}
              </span>
            </div>
          )}
        </div>
        <Leaderboard leaderboard={leaderboard} isFinal myName={myName} />
      </div>
    );
  }

  return (
    <div style={styles.page}>
      <div style={styles.centerFull}>
        <div style={{ fontSize: '3rem' }} className="animate-bounce">🎮</div>
        <p style={{ color: 'var(--text-muted)', marginTop: 16 }}>Connecting…</p>
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: '100vh',
    background: 'radial-gradient(ellipse at top, #1a1040 0%, #0f0f1a 60%)',
    color: 'var(--text)',
    paddingBottom: 40,
  },
  centerFull: {
    display: 'flex', flexDirection: 'column',
    alignItems: 'center', justifyContent: 'center',
    minHeight: '100vh', textAlign: 'center',
    padding: '24px',
  },
  title: {
    fontSize: '2.8rem', fontWeight: 900, lineHeight: 1,
  },
  subtitle: {
    color: 'var(--text-muted)', marginTop: 8, fontSize: '1rem',
  },
  nameInput: {
    width: '100%', padding: '16px 20px',
    background: 'rgba(255,255,255,0.08)',
    border: '2px solid rgba(255,255,255,0.15)',
    borderRadius: 16, fontSize: '1.2rem',
    color: 'white', outline: 'none',
    textAlign: 'center',
    transition: 'border-color 0.2s',
  },
  waitingCard: {
    background: 'rgba(255,255,255,0.05)',
    border: '1px solid rgba(255,255,255,0.1)',
    borderRadius: 24, padding: '32px 28px',
    marginTop: 32, textAlign: 'center',
    width: '100%', maxWidth: 340,
  },
  playerPill: (isMe) => ({
    background: isMe ? 'rgba(124,58,237,0.4)' : 'rgba(255,255,255,0.08)',
    border: isMe ? '1px solid var(--purple)' : '1px solid rgba(255,255,255,0.1)',
    borderRadius: 999, padding: '6px 14px',
    fontSize: '0.85rem', fontWeight: 600,
    color: isMe ? 'var(--purple-light)' : 'var(--text)',
  }),
  countdownNum: {
    fontSize: '8rem', fontWeight: 900, lineHeight: 1,
    background: 'linear-gradient(135deg, var(--yellow), var(--orange))',
    WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
    animation: 'countdown 1s ease',
  },
  badge: {
    display: 'inline-block', padding: '5px 12px',
    borderRadius: 999, fontSize: '0.72rem',
    fontWeight: 700, letterSpacing: 1,
    textTransform: 'uppercase',
    background: 'var(--purple)', color: 'white',
  },
  questionHeader: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    padding: '16px 20px',
    background: 'rgba(0,0,0,0.3)',
    borderBottom: '1px solid rgba(255,255,255,0.07)',
  },
  questionText: {
    padding: '24px 20px',
    background: 'rgba(255,255,255,0.04)',
    margin: '0 16px 20px',
    borderRadius: 20,
    marginTop: 20,
    border: '1px solid rgba(255,255,255,0.08)',
  },
  optionsList: {
    display: 'flex', flexDirection: 'column', gap: 12,
    padding: '0 16px',
  },
  optionBtn: (i, selected) => ({
    display: 'flex', alignItems: 'center',
    background: selected
      ? `${OPT_COLORS[i]}55`
      : `${OPT_COLORS[i]}15`,
    border: `2px solid ${selected ? OPT_COLORS[i] : OPT_COLORS[i] + '44'}`,
    borderRadius: 16, padding: '18px 16px',
    cursor: 'pointer', transition: 'transform 0.12s, background 0.2s',
    width: '100%', minHeight: 64,
    color: 'white',
    transform: selected ? 'scale(0.98)' : 'scale(1)',
  }),
  optLabel: (i) => ({
    width: 36, height: 36, borderRadius: '50%',
    background: OPT_COLORS[i],
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontWeight: 900, fontSize: '0.95rem',
    flexShrink: 0,
  }),
  optionsRevealList: {
    display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 20,
  },
  optReveal: (i, isCorrect, isMyOpt) => ({
    display: 'flex', alignItems: 'center', gap: 12,
    background: isCorrect
      ? 'rgba(16,185,129,0.2)'
      : isMyOpt
      ? 'rgba(239,68,68,0.15)'
      : 'rgba(255,255,255,0.04)',
    border: `2px solid ${isCorrect ? '#10b981' : isMyOpt ? '#ef4444' : 'rgba(255,255,255,0.08)'}`,
    borderRadius: 14, padding: '14px 16px',
  }),
  funFact: {
    background: 'rgba(251,191,36,0.1)',
    border: '1px solid rgba(251,191,36,0.3)',
    borderRadius: 14, padding: '14px 18px',
    color: 'var(--yellow)', fontSize: '0.9rem',
    display: 'flex', gap: 10, alignItems: 'flex-start',
  },
  pointsBadge: {
    background: 'linear-gradient(135deg, #10b981, #059669)',
    color: 'white', padding: '10px 28px',
    borderRadius: 999, fontSize: '1.5rem', fontWeight: 900,
    marginTop: 16, boxShadow: '0 4px 20px rgba(16,185,129,0.5)',
    animation: 'popIn 0.5s ease',
  },
  streakBadge: {
    background: 'linear-gradient(135deg, #f97316, #f59e0b)',
    color: 'white', padding: '8px 22px',
    borderRadius: 999, fontSize: '1.1rem', fontWeight: 800,
    marginTop: 12, animation: 'popIn 0.5s 0.2s ease both',
  },
};
