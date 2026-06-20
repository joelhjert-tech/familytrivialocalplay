import os from 'node:os';
import type { Server, Socket } from 'socket.io';
import { Player, PublicGameState, QuestionPack, TriviaQuestion } from './types';

type Room = {
  code: string;
  hostSocketId: string;
  pack: QuestionPack;
  players: Map<string, Player>;
  phase: PublicGameState['phase'];
  questionIndex: number;
  answers: Map<string, { optionIndex: number; answeredAt: number }>;
  readyPlayers: Set<string>;
  timerEndsAt: number | null;
  timerSeconds: number;
  timer: NodeJS.Timeout | null;
  reveal: PublicGameState['reveal'];
  joinUrl: string;
  adminPlayerId: string | null;
  decoyImageIdx: number | null;
};

const DEFAULT_TIMER_SECONDS = 20;
const TIMER_OPTIONS = [10, 15, 20, 30, 45, 60];

export class GameManager {
  private rooms = new Map<string, Room>();

  constructor(private io: Server) {}

  createRoom(hostSocket: Socket, pack: QuestionPack, origin: string, timerSeconds?: number) {
    const code = this.generateRoomCode();
    const hostIp = getLocalIp();
    const base = hostIp ? `http://${hostIp}:5173` : origin;
    const room: Room = {
      code,
      hostSocketId: hostSocket.id,
      pack,
      players: new Map(),
      phase: 'lobby',
      questionIndex: -1,
      answers: new Map(),
      readyPlayers: new Set(),
      adminPlayerId: null,
      decoyImageIdx: null,
      timerEndsAt: null,
      timerSeconds: TIMER_OPTIONS.includes(timerSeconds ?? DEFAULT_TIMER_SECONDS) ? (timerSeconds ?? DEFAULT_TIMER_SECONDS) : DEFAULT_TIMER_SECONDS,
      timer: null,
      reveal: null,
      joinUrl: `${base}/join?room=${code}`,
    };
    this.rooms.set(code, room);
    hostSocket.join(code);
    hostSocket.data.role = 'host';
    hostSocket.data.roomCode = code;
    this.emitRoom(room);
    return this.publicState(room);
  }

  joinRoom(socket: Socket, roomCode: string, name: string, previousPlayerId?: string) {
    const room = this.rooms.get(roomCode.toUpperCase());
    if (!room) return { ok: false, error: 'Room not found.' };

    const cleanName = name.trim().slice(0, 18);
    if (!cleanName) return { ok: false, error: 'Enter a player name.' };

    const existingReconnect = previousPlayerId ? room.players.get(previousPlayerId) : undefined;
    if (existingReconnect && existingReconnect.name.toLowerCase() === cleanName.toLowerCase()) {
      existingReconnect.connected = true;
      socket.join(room.code);
      socket.data.role = 'player';
      socket.data.roomCode = room.code;
      socket.data.playerId = existingReconnect.id;
      this.emitRoom(room);
      return { ok: true, playerId: existingReconnect.id, state: this.publicState(room) };
    }

    const duplicate = [...room.players.values()].some((player) => {
      return player.connected && player.name.toLowerCase() === cleanName.toLowerCase();
    });
    if (duplicate) return { ok: false, error: 'That name is already taken.' };
    if (room.phase !== 'lobby') return { ok: false, error: 'Game already started.' };

    const player: Player = {
      id: crypto.randomUUID(),
      name: cleanName,
      score: 0,
      connected: true,
    };
    room.players.set(player.id, player);
    if (!room.adminPlayerId) room.adminPlayerId = player.id;
    socket.join(room.code);
    socket.data.role = 'player';
    socket.data.roomCode = room.code;
    socket.data.playerId = player.id;
    this.emitRoom(room);
    return { ok: true, playerId: player.id, state: this.publicState(room) };
  }

  startGame(socket: Socket) {
    const room = this.hostRoom(socket) ?? this.adminRoom(socket);
    if (!room || room.phase !== 'lobby') return;
    this.doStart(room);
  }

  private doStart(room: Room) {
    room.questionIndex = -1;
    for (const player of room.players.values()) {
      player.score = 0;
      delete player.lastAnswer;
    }
    this.nextQuestion(room);
  }

  submitAnswer(socket: Socket, optionIndex: number) {
    const room = this.rooms.get(socket.data.roomCode);
    const player = room?.players.get(socket.data.playerId);
    if (!room || !player || room.phase !== 'question' || !room.timerEndsAt) return;
    if (Date.now() > room.timerEndsAt) return;
    if (room.answers.has(player.id)) return;
    room.answers.set(player.id, { optionIndex, answeredAt: Date.now() });
    socket.emit('answer:locked', { optionIndex });
    this.emitRoom(room);
  }

  reveal(socket: Socket) {
    const room = this.hostRoom(socket) ?? this.adminRoom(socket);
    if (!room || room.phase !== 'question') return;
    this.endQuestion(room);
  }

  next(socket: Socket) {
    const room = this.hostRoom(socket) ?? this.adminRoom(socket);
    if (!room) return;
    this.nextQuestion(room);
  }

  setTimer(socket: Socket, timerSeconds: number) {
    const room = this.hostRoom(socket) ?? this.adminRoom(socket);
    if (!room || !TIMER_OPTIONS.includes(timerSeconds)) return;
    room.timerSeconds = timerSeconds;
    this.emitRoom(room);
  }

  playerReady(socket: Socket) {
    const room = this.rooms.get(socket.data.roomCode);
    const player = room?.players.get(socket.data.playerId);
    if (!room || !player || room.phase !== 'reveal') return;
    room.readyPlayers.add(player.id);
    const connectedPlayers = [...room.players.values()].filter((p) => p.connected);
    this.emitRoom(room);
    if (connectedPlayers.length > 0 && connectedPlayers.every((p) => room.readyPlayers.has(p.id))) {
      this.nextQuestion(room);
    }
  }

  restart(socket: Socket) {
    const room = this.hostRoom(socket);
    if (!room) return;
    room.phase = 'lobby';
    room.questionIndex = -1;
    room.answers.clear();
    room.reveal = null;
    room.timerEndsAt = null;
    for (const player of room.players.values()) {
      player.score = 0;
      delete player.lastAnswer;
    }
    this.clearTimer(room);
    this.emitRoom(room);
  }

  disconnect(socket: Socket) {
    const room = this.rooms.get(socket.data.roomCode);
    if (!room) return;
    if (socket.data.role === 'host') {
      this.clearTimer(room);
      this.io.to(room.code).emit('room:closed');
      this.rooms.delete(room.code);
      return;
    }
    const player = room.players.get(socket.data.playerId);
    if (player) {
      player.connected = false;
      if (room.adminPlayerId === player.id) {
        const next = [...room.players.values()].find((p) => p.connected && p.id !== player.id);
        room.adminPlayerId = next?.id ?? null;
      }
      this.emitRoom(room);
    }
  }

  private adminRoom(socket: Socket) {
    const room = this.rooms.get(socket.data.roomCode);
    return room?.adminPlayerId === socket.data.playerId ? room : null;
  }

  private nextQuestion(room: Room) {
    this.clearTimer(room);
    room.questionIndex += 1;
    room.answers.clear();
    room.readyPlayers.clear();
    const candidates = room.pack.questions
      .map((q, i) => i)
      .filter((i) => i !== room.questionIndex && !!room.pack.questions[i]?.image);
    room.decoyImageIdx = candidates.length > 0
      ? candidates[Math.floor(Math.random() * candidates.length)]
      : null;
    room.reveal = null;
    if (room.questionIndex >= room.pack.questions.length) {
      room.phase = 'final';
      room.timerEndsAt = null;
      this.emitRoom(room);
      return;
    }
    for (const player of room.players.values()) delete player.lastAnswer;
    room.phase = 'question';
    room.timerEndsAt = Date.now() + room.timerSeconds * 1000;
    room.timer = setTimeout(() => this.endQuestion(room), room.timerSeconds * 1000 + 250);
    this.emitRoom(room);
  }

  private endQuestion(room: Room) {
    if (room.phase !== 'question') return;
    this.clearTimer(room);
    const question = room.pack.questions[room.questionIndex];
    const startedAt = (room.timerEndsAt ?? Date.now()) - room.timerSeconds * 1000;
    const stats = question.options.map(() => 0);

    for (const player of room.players.values()) {
      const answer = room.answers.get(player.id);
      if (!answer) {
        player.lastAnswer = { optionIndex: -1, correct: false, points: 0 };
        continue;
      }
      stats[answer.optionIndex] = (stats[answer.optionIndex] ?? 0) + 1;
      const correct = answer.optionIndex === question.correctIndex;
      const elapsedRatio = Math.min(Math.max((answer.answeredAt - startedAt) / (room.timerSeconds * 1000), 0), 1);
      const points = correct ? Math.round(1000 - elapsedRatio * 500) : -100;
      player.score += points;
      player.lastAnswer = { optionIndex: answer.optionIndex, correct, points };
    }

    room.phase = 'reveal';
    room.timerEndsAt = null;
    room.reveal = { correctIndex: question.correctIndex, stats };
    this.emitRoom(room);
  }

  private publicState(room: Room): PublicGameState {
    const question = room.pack.questions[room.questionIndex];
    const decoy = room.decoyImageIdx != null ? room.pack.questions[room.decoyImageIdx] : null;
    const displayImage = room.phase === 'question' && decoy ? decoy : question;
    const publicQuestion: Omit<TriviaQuestion, 'correctIndex'> | null = question
      ? {
          question: question.question,
          options: question.options,
          category: question.category,
          difficulty: question.difficulty,
          timeLimit: question.timeLimit,
          image: displayImage?.image,
          imageAttribution: displayImage?.imageAttribution,
        }
      : null;
    const players = [...room.players.values()];
    return {
      roomCode: room.code,
      phase: room.phase,
      players,
      questionIndex: room.questionIndex,
      totalQuestions: room.pack.questions.length,
      currentQuestion: publicQuestion,
      reveal: room.reveal,
      timerEndsAt: room.timerEndsAt,
      timerSeconds: room.timerSeconds,
      leaderboard: [...players].sort((a, b) => b.score - a.score),
      joinUrl: room.joinUrl,
      packTitle: room.pack.title,
      readyCount: room.readyPlayers.size,
      adminPlayerId: room.adminPlayerId ?? null,
    };
  }

  private emitRoom(room: Room) {
    this.io.to(room.code).emit('game:state', this.publicState(room));
  }

  private hostRoom(socket: Socket) {
    const room = this.rooms.get(socket.data.roomCode);
    return room?.hostSocketId === socket.id ? room : null;
  }

  private clearTimer(room: Room) {
    if (room.timer) clearTimeout(room.timer);
    room.timer = null;
  }

  private generateRoomCode() {
    let code = '';
    do {
      code = Math.random().toString(36).slice(2, 6).toUpperCase();
    } while (this.rooms.has(code));
    return code;
  }
}

export function getLocalIp() {
  for (const infos of Object.values(os.networkInterfaces())) {
    for (const info of infos ?? []) {
      if (info.family === 'IPv4' && !info.internal) return info.address;
    }
  }
  return null;
}
