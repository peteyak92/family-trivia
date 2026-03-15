const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const os = require('os');
const path = require('path');
const questions = require('./questions');

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] }
});

// Get local IP for displaying to host
function getLocalIP() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return 'localhost';
}

const LOCAL_IP = getLocalIP();
const CLIENT_PORT = 5173;

// Game state
let state = {
  status: 'lobby', // lobby | countdown | question | reveal | leaderboard | ended
  players: {},     // { socketId: { name, score, answeredThisRound, lastAnswerCorrect, streak } }
  hostId: null,
  currentQuestionIndex: -1,
  currentAnswers: {}, // { socketId: answerIndex }
  timer: null,
  timeLeft: 0,
  questionStartTime: null,
};

function resetGame() {
  clearInterval(state.timer);
  state.status = 'lobby';
  state.currentQuestionIndex = -1;
  state.currentAnswers = {};
  state.timer = null;
  state.timeLeft = 0;
  state.questionStartTime = null;
  // Reset player scores but keep players in lobby
  for (const id in state.players) {
    state.players[id].score = 0;
    state.players[id].answeredThisRound = false;
    state.players[id].lastAnswerCorrect = null;
    state.players[id].streak = 0;
  }
}

function getLeaderboard() {
  return Object.entries(state.players)
    .map(([id, p]) => ({ id, name: p.name, score: p.score, streak: p.streak }))
    .sort((a, b) => b.score - a.score);
}

function broadcastPlayerList() {
  io.emit('game:players', Object.values(state.players).map(p => ({ name: p.name, score: p.score })));
}

function sendQuestion() {
  const q = questions[state.currentQuestionIndex];
  state.currentAnswers = {};
  state.questionStartTime = Date.now();
  state.timeLeft = 15;

  // Reset per-round state
  for (const id in state.players) {
    state.players[id].answeredThisRound = false;
    state.players[id].lastAnswerCorrect = null;
  }

  state.status = 'question';

  // Send question WITHOUT correct answer
  const questionPayload = {
    index: state.currentQuestionIndex,
    total: questions.length,
    question: q.question,
    options: q.options,
    category: q.category,
    timeLimit: 15,
  };

  io.emit('game:question', questionPayload);

  // Start countdown timer
  clearInterval(state.timer);
  state.timer = setInterval(() => {
    state.timeLeft--;
    io.emit('game:timer', { timeLeft: state.timeLeft });
    if (state.timeLeft <= 0) {
      clearInterval(state.timer);
      revealAnswer();
    }
  }, 1000);
}

function revealAnswer() {
  if (state.status !== 'question') return;
  clearInterval(state.timer);
  state.status = 'reveal';

  const q = questions[state.currentQuestionIndex];

  // Calculate scores for anyone who didn't answer
  // (already handled on answer submission)

  const answerCounts = [0, 0, 0, 0];
  for (const ans of Object.values(state.currentAnswers)) {
    answerCounts[ans]++;
  }

  io.emit('game:reveal', {
    correctIndex: q.correct,
    funFact: q.funFact,
    answerCounts,
    leaderboard: getLeaderboard(),
  });

  // After 4 seconds go to leaderboard
  setTimeout(() => {
    io.emit('game:leaderboard', { leaderboard: getLeaderboard() });
    state.status = 'leaderboard';
  }, 4000);
}

io.on('connection', (socket) => {
  console.log(`Connected: ${socket.id}`);

  // HOST joins
  socket.on('host:join', () => {
    state.hostId = socket.id;
    socket.emit('host:welcome', {
      localIP: LOCAL_IP,
      clientPort: CLIENT_PORT,
      playerUrl: `http://${LOCAL_IP}:${CLIENT_PORT}`,
      players: Object.values(state.players).map(p => ({ name: p.name, score: p.score })),
      status: state.status,
      questions: questions.map(q => ({ question: q.question, category: q.category })),
    });
    console.log(`Host joined: ${socket.id}`);
  });

  // PLAYER joins
  socket.on('player:join', ({ name }) => {
    if (!name || name.trim() === '') return;
    const cleanName = name.trim().slice(0, 20);

    state.players[socket.id] = {
      name: cleanName,
      score: 0,
      answeredThisRound: false,
      lastAnswerCorrect: null,
      streak: 0,
    };

    socket.emit('player:joined', { name: cleanName });

    // If game is in progress, send current state
    if (state.status === 'question') {
      const q = questions[state.currentQuestionIndex];
      socket.emit('game:question', {
        index: state.currentQuestionIndex,
        total: questions.length,
        question: q.question,
        options: q.options,
        category: q.category,
        timeLimit: 15,
        timeLeft: state.timeLeft,
      });
    } else if (state.status === 'ended') {
      socket.emit('game:ended', { leaderboard: getLeaderboard() });
    }

    broadcastPlayerList();
    io.to(state.hostId).emit('host:playerJoined', { name: cleanName, total: Object.keys(state.players).length });
    console.log(`Player joined: ${cleanName}`);
  });

  // HOST starts game
  socket.on('host:startGame', () => {
    if (socket.id !== state.hostId) return;
    if (Object.keys(state.players).length === 0) {
      socket.emit('host:error', { message: 'Need at least one player to start!' });
      return;
    }
    resetGame();
    // Re-add players (resetGame cleared scores but kept players)
    state.status = 'countdown';
    io.emit('game:countdown', { count: 3 });
    let count = 2;
    const cd = setInterval(() => {
      io.emit('game:countdown', { count });
      count--;
      if (count < 0) {
        clearInterval(cd);
        state.currentQuestionIndex = 0;
        sendQuestion();
      }
    }, 1000);
  });

  // PLAYER submits answer
  socket.on('player:answer', ({ answerIndex }) => {
    if (state.status !== 'question') return;
    if (state.players[socket.id]?.answeredThisRound) return;
    if (answerIndex < 0 || answerIndex > 3) return;

    const player = state.players[socket.id];
    if (!player) return;

    player.answeredThisRound = true;
    state.currentAnswers[socket.id] = answerIndex;

    const q = questions[state.currentQuestionIndex];
    const isCorrect = answerIndex === q.correct;
    const timeElapsed = (Date.now() - state.questionStartTime) / 1000;
    const speedBonus = Math.max(0, Math.floor((15 - timeElapsed) * 10));

    if (isCorrect) {
      player.streak++;
      const streakBonus = Math.min(player.streak - 1, 3) * 50;
      const points = 100 + speedBonus + streakBonus;
      player.score += points;
      player.lastAnswerCorrect = true;
      socket.emit('player:answerResult', { correct: true, points, streak: player.streak });
    } else {
      player.streak = 0;
      player.lastAnswerCorrect = false;
      socket.emit('player:answerResult', { correct: false, points: 0, streak: 0 });
    }

    // Update host with answer count
    const answeredCount = Object.keys(state.currentAnswers).length;
    const totalPlayers = Object.keys(state.players).length;
    io.to(state.hostId).emit('host:answerUpdate', { answered: answeredCount, total: totalPlayers });

    // If everyone answered, reveal early
    if (answeredCount === totalPlayers) {
      clearInterval(state.timer);
      revealAnswer();
    }
  });

  // HOST goes to next question
  socket.on('host:nextQuestion', () => {
    if (socket.id !== state.hostId) return;
    state.currentQuestionIndex++;
    if (state.currentQuestionIndex >= questions.length) {
      state.status = 'ended';
      io.emit('game:ended', { leaderboard: getLeaderboard() });
    } else {
      sendQuestion();
    }
  });

  // HOST resets game
  socket.on('host:resetGame', () => {
    if (socket.id !== state.hostId) return;
    resetGame();
    io.emit('game:reset');
    broadcastPlayerList();
  });

  // Disconnection
  socket.on('disconnect', () => {
    if (socket.id === state.hostId) {
      console.log('Host disconnected');
      state.hostId = null;
    } else if (state.players[socket.id]) {
      const name = state.players[socket.id].name;
      delete state.players[socket.id];
      broadcastPlayerList();
      if (state.hostId) {
        io.to(state.hostId).emit('host:playerLeft', { name, total: Object.keys(state.players).length });
      }
      console.log(`Player left: ${name}`);
    }
  });
});

app.get('/health', (req, res) => res.json({ ok: true }));

// Serve the React build in production
const clientDist = path.join(__dirname, '..', 'client', 'dist');
app.use(express.static(clientDist));
app.get('*', (req, res) => {
  res.sendFile(path.join(clientDist, 'index.html'));
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`\n🎮 Family Trivia Server running!`);
  console.log(`   Server: http://localhost:${PORT}`);
  console.log(`   Local IP: ${LOCAL_IP}`);
  console.log(`   Players join at: http://${LOCAL_IP}:${CLIENT_PORT}\n`);
});
