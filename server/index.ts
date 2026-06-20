import express from 'express';
import cors from 'cors';
import http from 'node:http';
import { Server } from 'socket.io';
import { listQuestionPacks, readQuestionPack, writeQuestionPack } from './questionPacks';
import { GameManager, getLocalIp } from './gameManager';
import { GameMode, QuestionPack } from './types';

const PORT = Number(process.env.PORT) || 3001;
const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: true },
});
const games = new GameManager(io);

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function combinePacks(packs: QuestionPack[], questionCount?: number): QuestionPack {
  const shuffledPacks = packs.map((pack) => ({ ...pack, questions: shuffle(pack.questions) }));
  const totalAvailable = shuffledPacks.reduce((sum, pack) => sum + pack.questions.length, 0);
  const target = questionCount && questionCount > 0 ? Math.min(questionCount, totalAvailable) : totalAvailable;

  let questions;
  if (shuffledPacks.length === 1) {
    questions = shuffledPacks[0].questions.slice(0, target);
  } else {
    const base = Math.floor(target / shuffledPacks.length);
    let remainder = target - base * shuffledPacks.length;
    questions = shuffledPacks.flatMap((pack) => {
      const quota = Math.min(base + (remainder-- > 0 ? 1 : 0), pack.questions.length);
      return pack.questions.slice(0, quota);
    });
    questions = shuffle(questions);
  }

  if (packs.length === 1) return { ...packs[0], questions };
  return {
    id: `combined-${packs.map((pack) => pack.id).join('-')}`,
    title: packs.map((pack) => pack.title).join(' + '),
    description: `Combined pack: ${packs.map((pack) => pack.title).join(', ')}`,
    questions,
  };
}

app.use(cors());
app.use(express.json({ limit: '2mb' }));
app.use('/assets', express.static('public/assets'));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, localIp: getLocalIp(), serverPort: PORT, clientPort: 5173 });
});

app.get('/api/question-packs', async (_req, res, next) => {
  try {
    res.json(await listQuestionPacks());
  } catch (error) {
    next(error);
  }
});

app.get('/api/question-packs/:id', async (req, res, next) => {
  try {
    res.json(await readQuestionPack(req.params.id));
  } catch (error) {
    next(error);
  }
});

app.post('/api/question-packs/:id', async (req, res, next) => {
  try {
    const pack = req.body as QuestionPack;
    res.json(await writeQuestionPack({ ...pack, id: req.params.id }));
  } catch (error) {
    next(error);
  }
});

io.on('connection', (socket) => {
  socket.on('host:create', async ({ packIds, origin, timerSeconds, questionCount, mode }: { packIds: string[]; origin: string; timerSeconds?: number; questionCount?: number; mode?: GameMode }, cb) => {
    try {
      const ids = packIds?.length ? packIds : ['general'];
      const packs = await Promise.all(ids.map((id) => readQuestionPack(id)));
      const pack = combinePacks(packs, questionCount);
      cb({ ok: true, state: games.createRoom(socket, pack, origin, timerSeconds, mode) });
    } catch {
      cb({ ok: false, error: 'Could not load question pack.' });
    }
  });

  socket.on('player:join', ({ roomCode, name, previousPlayerId }, cb) => {
    cb(games.joinRoom(socket, roomCode, name, previousPlayerId));
  });

  socket.on('player:set-team', ({ teamId }) => games.setTeam(socket, teamId));

  socket.on('host:start', () => games.startGame(socket));
  socket.on('host:reveal', () => games.reveal(socket));
  socket.on('host:next', () => games.next(socket));
  socket.on('host:restart', () => games.restart(socket));
  socket.on('host:set-timer', ({ timerSeconds }) => games.setTimer(socket, timerSeconds));
  socket.on('player:answer', ({ optionIndex }) => games.submitAnswer(socket, optionIndex));
  socket.on('player:ready', () => games.playerReady(socket));
  socket.on('player:admin-start', () => games.startGame(socket));
  socket.on('player:admin-reveal', () => games.reveal(socket));
  socket.on('player:admin-next', () => games.next(socket));
  socket.on('player:admin-set-timer', ({ timerSeconds }) => games.setTimer(socket, timerSeconds));
  socket.on('disconnect', () => games.disconnect(socket));
});

server.listen(PORT, '0.0.0.0', () => {
  const ip = getLocalIp() ?? 'localhost';
  console.log(`Backend: http://${ip}:${PORT}`);
  console.log(`Frontend dev URL: http://${ip}:5173`);
});
