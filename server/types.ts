export type GamePhase = 'idle' | 'lobby' | 'question' | 'reveal' | 'leaderboard' | 'final';

export type GameMode = 'classic' | 'kids' | 'speed' | 'teams' | 'survivor';

export type Team = {
  id: string;
  name: string;
  color: string;
};

export type TeamScore = {
  id: string;
  name: string;
  color: string;
  score: number;
};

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

export type Player = {
  id: string;
  name: string;
  score: number;
  connected: boolean;
  teamId?: string | null;
  lives?: number | null;
  streak?: number;
  eliminated?: boolean;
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
  mode: GameMode;
  teams: Team[];
  teamLeaderboard: TeamScore[] | null;
  livesMax: number | null;
};
