export type GamePhase = 'idle' | 'lobby' | 'question' | 'reveal' | 'leaderboard' | 'final';

export type TriviaQuestion = {
  question: string;
  options: string[];
  correctIndex: number;
  category?: string;
  difficulty?: string;
  timeLimit?: number;
  image?: string;
  imageAttribution?: string;
};

export type QuestionPack = {
  id: string;
  title: string;
  description?: string;
  category?: string;
  subcategory?: string;
  theme?: string;
  decade?: string;
  era?: string;
  year?: number;
  difficulty?: string;
  questions: TriviaQuestion[];
};

export type QuestionPackSummary = {
  id: string;
  title: string;
  description: string;
  category: string;
  subcategory?: string;
  theme?: string;
  decade?: string;
  era?: string;
  year?: number;
  difficulty?: string;
  count: number;
};

export const TIMER_OPTIONS = [10, 15, 20, 30, 45, 60] as const;
export type TimerSeconds = (typeof TIMER_OPTIONS)[number];

export type Player = {
  id: string;
  name: string;
  score: number;
  connected: boolean;
  lastAnswer?: {
    optionIndex: number;
    correct: boolean;
    points: number;
  };
};

export type PublicGameState = {
  roomCode: string;
  phase: GamePhase;
  players: Player[];
  questionIndex: number;
  totalQuestions: number;
  currentQuestion: Omit<TriviaQuestion, 'correctIndex'> | null;
  reveal: {
    correctIndex: number;
    stats: number[];
  } | null;
  timerEndsAt: number | null;
  timerSeconds: number;
  leaderboard: Player[];
  joinUrl: string;
  packTitle: string;
  readyCount: number;
  adminPlayerId: string | null;
};
