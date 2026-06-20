import os from 'node:os';
import type { Server, Socket } from 'socket.io';
import { GameMode, Player, PublicGameState, QuestionPack, Team, TriviaQuestion } from './types';

type ModeConfig = {
  forceTimerSeconds: number | null;
  basePoints: number;
  minPoints: number;
  wrongPenalty: number;
  autoRevealWhenAllAnswered: boolean;
  streakBonus: boolean;
  teams: boolean;
  survivorLives: number | null;
};

const MODE_PRESETS: Record<GameMode, ModeConfig> = {
  classic: { forceTimerSeconds: null, basePoints: 1000, minPoints: 500, wrongPenalty: 100, autoRevealWhenAllAnswered: false, streakBonus: false, teams: false, survivorLives: null },
  kids: { forceTimerSeconds: null, basePoints: 1000, minPoints: 1000, wrongPenalty: 0, autoRevealWhenAllAnswered: false, streakBonus: false, teams: false, survivorLives: null },
  speed: { forceTimerSeconds: 10, basePoints: 1000, minPoints: 500, wrongPenalty: 100, autoRevealWhenAllAnswered: true, streakBonus: true, teams: false, survivorLives: null },
  teams: { forceTimerSeconds: null, basePoints: 1000, minPoints: 500, wrongPenalty: 100, autoRevealWhenAllAnswered: false, streakBonus: false, teams: true, survivorLives: null },
  survivor: { forceTimerSeconds: null, basePoints: 1000, minPoints: 500, wrongPenalty: 0, autoRevealWhenAllAnswered: false, streakBonus: false, teams: false, survivorLives: 3 },
};

const DEFAULT_TEAMS: Team[] = [
  { id: 'red', name: 'Red Raptors', color: '#ef4444' },
  { id: 'blue', name: 'Blue Bears', color: '#3b82f6' },
];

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
  mode: GameMode;
  config: ModeConfig;
  teams: Team[];
};

const DEFAULT_TIMER_SECONDS = 20;
const TIMER_OPTIONS = [10, 15, 20, 30, 45, 60];

export class GameManager {
  private rooms = new Map<string, Room>();

  constructor(private io: Server) {}

  createRoom(hostSocket: Socket, pack: QuestionPack, origin: string, timerSeconds?: number, mode?: GameMode) {
    const code = this.generateRoomCode();
    const hostIp = getLocalIp();
    const base = hostIp ? `http://${hostIp}:5173` : origin;
    const resolvedMode: GameMode = mode && MODE_PRESETS[mode] ? mode : 'classic';
    const config = MODE_PRESETS[resolvedMode];
    const requestedTimer = TIMER_OPTIONS.includes(timerSeconds ?? DEFAULT_TIMER_SECONDS) ? (timerSeconds ?? DEFAULT_TIMER_SECONDS) : DEFAULT_TIMER_SECONDS;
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
      timerSeconds: config.forceTimerSeconds ?? requestedTimer,
      timer: null,
      reveal: null,
      joinUrl: `${base}/join?room=${code}`,
      mode: resolvedMode,
      config,
      teams: config.teams ? DEFAULT_TEAMS : [],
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
      teamId: room.config.teams ? this.leastPopulatedTeam(room) : null,
      lives: room.config.survivorLives,
      streak: 0,
      eliminated: false,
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
      player.lives = room.config.survivorLives;
      player.streak = 0;
      player.eliminated = false;
      delete player.lastAnswer;
    }
    this.nextQuestion(room);
  }

  submitAnswer(socket: Socket, optionIndex: number) {
    const room = this.rooms.get(socket.data.roomCode);
    const player = room?.players.get(socket.data.playerId);
    if (!room || !player || player.eliminated || room.phase !== 'question' || !room.timerEndsAt) return;
    if (Date.now() > room.timerEndsAt) return;
    if (room.answers.has(player.id)) return;
    room.answers.set(player.id, { optionIndex, answeredAt: Date.now() });
    socket.emit('answer:locked', { optionIndex });
    this.emitRoom(room);

    if (room.config.autoRevealWhenAllAnswered) {
      const activePlayers = [...room.players.values()].filter((p) => p.connected && !p.eliminated);
      if (activePlayers.length > 0 && activePlayers.every((p) => room.answers.has(p.id))) {
        this.endQuestion(room);
      }
    }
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
    if (!room || room.config.forceTimerSeconds != null || !TIMER_OPTIONS.includes(timerSeconds)) return;
    room.timerSeconds = timerSeconds;
    this.emitRoom(room);
  }

  setTeam(socket: Socket, teamId: string) {
    const room = this.rooms.get(socket.data.roomCode);
    const player = room?.players.get(socket.data.playerId);
    if (!room || !player || room.phase !== 'lobby' || !room.config.teams) return;
    if (!room.teams.some((team) => team.id === teamId)) return;
    player.teamId = teamId;
    this.emitRoom(room);
  }

  private leastPopulatedTeam(room: Room): string {
    const counts = new Map(room.teams.map((team) => [team.id, 0]));
    for (const player of room.players.values()) {
      if (player.teamId && counts.has(player.teamId)) counts.set(player.teamId, (counts.get(player.teamId) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => a[1] - b[1])[0][0];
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
      player.lives = room.config.survivorLives;
      player.streak = 0;
      player.eliminated = false;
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

    if (room.config.survivorLives != null && room.players.size > 1) {
      const alive = [...room.players.values()].filter((p) => !p.eliminated);
      if (alive.length <= 1) {
        room.phase = 'final';
        room.timerEndsAt = null;
        this.emitRoom(room);
        return;
      }
    }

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
    const { basePoints, minPoints, wrongPenalty, streakBonus, survivorLives } = room.config;

    for (const player of room.players.values()) {
      if (player.eliminated) continue;
      const answer = room.answers.get(player.id);
      if (!answer) {
        player.lastAnswer = { optionIndex: -1, correct: false, points: 0 };
        player.streak = 0;
        if (survivorLives != null) {
          player.lives = Math.max(0, (player.lives ?? survivorLives) - 1);
          if (player.lives <= 0) player.eliminated = true;
        }
        continue;
      }
      stats[answer.optionIndex] = (stats[answer.optionIndex] ?? 0) + 1;
      const correct = answer.optionIndex === question.correctIndex;
      const elapsedRatio = Math.min(Math.max((answer.answeredAt - startedAt) / (room.timerSeconds * 1000), 0), 1);
      let points = correct ? Math.round(minPoints + (basePoints - minPoints) * (1 - elapsedRatio)) : -wrongPenalty;

      if (correct) {
        player.streak = (player.streak ?? 0) + 1;
        if (streakBonus && player.streak > 1) points += Math.min(player.streak - 1, 5) * 50;
      } else {
        player.streak = 0;
        if (survivorLives != null) {
          player.lives = Math.max(0, (player.lives ?? survivorLives) - 1);
          if (player.lives <= 0) player.eliminated = true;
        }
      }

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
    const teamLeaderboard = room.config.teams
      ? room.teams
          .map((team) => ({
            id: team.id,
            name: team.name,
            color: team.color,
            score: players.filter((p) => p.teamId === team.id).reduce((sum, p) => sum + p.score, 0),
          }))
          .sort((a, b) => b.score - a.score)
      : null;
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
      mode: room.mode,
      teams: room.teams,
      teamLeaderboard,
      livesMax: room.config.survivorLives,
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
