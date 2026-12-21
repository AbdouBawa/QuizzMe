import {
  DUEL_DEFAULTS,
  type Answer,
  type AnswerMode,
  type AnswerModes,
  type Level,
  type Mix,
} from "@quizzme/quiz-core";
import type { QuizId } from "./registry";

/** The one difficulty setting of a duel; same ids and labels as the item levels. */
export type DifficultyId = Level;

export interface DifficultyPreset {
  /** Share of easy/medium/hard items. */
  readonly mix: Mix;
  /** How every question is answered at this difficulty (regardless of the item level). */
  readonly answerModes: AnswerModes;
}

const choice = (optionCount: number): AnswerMode => ({ kind: "choice", optionCount });
const allLevels = (mode: AnswerMode): AnswerModes => ({ easy: mode, medium: mode, hard: mode });

/** Easy: 4 options, mostly easy items. Medium: 6 options. Hard: typing only, mostly hard items. */
export const DIFFICULTY_PRESETS: Readonly<Record<DifficultyId, DifficultyPreset>> = {
  easy: { mix: { easy: 60, medium: 30, hard: 10 }, answerModes: allLevels(choice(4)) },
  medium: { mix: { easy: 40, medium: 30, hard: 30 }, answerModes: allLevels(choice(6)) },
  hard: { mix: { easy: 20, medium: 30, hard: 50 }, answerModes: allLevels({ kind: "type" }) },
};

export interface DuelSettings {
  readonly quizId: QuizId;
  readonly count: number;
  readonly difficulty: DifficultyId;
  readonly roundSeconds: number;
}

export const DEFAULT_SETTINGS: DuelSettings = {
  quizId: "flags",
  count: DUEL_DEFAULTS.questionCount,
  difficulty: "medium",
  roundSeconds: DUEL_DEFAULTS.roundSeconds,
};

/** One player's answer in a round, already scored. */
export interface PlayerAnswer {
  readonly answer: Answer;
  readonly correct: boolean;
  readonly elapsedMs: number;
  readonly points: number;
}

/** A closed round: the solution and both answers (null = no answer in time). */
export interface RoundResult {
  readonly index: number;
  readonly itemId: string;
  readonly level: Level;
  readonly me: PlayerAnswer | null;
  readonly opponent: PlayerAnswer | null;
}

export interface Scores {
  readonly me: number;
  readonly opponent: number;
}
