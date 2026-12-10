// Shapes shared by the live-game API and the host/player screens.

import type { Difficulty, QuestionType, Text } from "./questions";

/** The question on screen, options already in this game's shuffled order. */
export type CurrentQuestion = {
  question: Text;
  options: Text[];
  difficulty: Difficulty;
  type: QuestionType;
  /** Reveal/finished only. */
  explanation: Text | null;
};

export type Phase = "lobby" | "question" | "reveal" | "finished";

export type RankedPlayer = { id: string; name: string; score: number; rank: number; team?: string };

/** Team score = average of its members' scores, so bigger teams don't win just by size. */
export type RankedTeam = { name: string; score: number; members: number; rank: number };

/** Host-only, once the game has finished: how each question went. */
export type QuestionReport = {
  qIndex: number;
  questionId: string;
  text: Text;
  skipped: boolean;
  answered: number;
  correct: number;
  /** Average answer time in ms of everyone who answered, or null. */
  avgMs: number | null;
};

/** Host-only, once the game has finished: one row per player for the CSV export. */
export type PlayerReport = { name: string; team?: string; score: number; correct: number; answered: number };

export type GameView = {
  pin: string;
  quizId: string;
  /** Name of an AI quiz (its topic); null for ready-made quizzes. */
  title: Text | null;
  phase: Phase;
  qIndex: number;
  total: number;
  questionId: string | null;
  current: CurrentQuestion | null;
  /** Server clock at response time, so clients can correct for skew. */
  serverNow: number;
  questionStartedAt: number;
  timeLimitMs: number;
  /** Server time the host paused the current question, or null while it runs. */
  pausedAt: number | null;
  /** The current question was skipped by the host (not scored). */
  skipped: boolean;
  playerCount: number;
  answeredCount: number;
  /** Lobby: everyone who joined. Reveal/finished: ranked top players. */
  players: RankedPlayer[];
  /** Team names chosen by the host; empty when everyone plays for themselves. */
  teamNames: string[];
  /** Reveal/finished: teams ranked by average score. Lobby: member counts. */
  teams: RankedTeam[];
  /** Reveal/finished only: how many picked each option. */
  distribution: number[] | null;
  /** Reveal/finished only: index of the correct option. */
  answer: number | null;
  /** Reveal/finished only: the fastest correct answers to this question, with their bonus. */
  fastest: { name: string; ms: number; bonus: number }[];
  /** Present when the request carries a player id that is (still) in the game. */
  you: {
    id: string;
    name: string;
    team?: string;
    score: number;
    rank: number;
    answered: boolean;
    correctCount: number;
    /** points = speed points + fastest bonus; ms = time taken to answer. */
    last: { choice: number; correct: boolean; points: number; bonus: number; ms: number | null } | null;
  } | null;
  isHost: boolean;
  /** The host ended the game (or left) before all questions were asked. */
  endedEarly: boolean;
  /** Host only, finished games only. */
  report: { questions: QuestionReport[]; players: PlayerReport[] } | null;
};
