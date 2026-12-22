import {
  DEFAULT_DUEL_DIFFICULTY,
  type Answer,
  type DuelDifficulty,
  type Level,
} from "@quizzme/quiz-core";
import type { QuizId } from "@/quiz/registry";

/** The one difficulty setting of a duel (see DUEL_PRESETS in quiz-core). */
export type DifficultyId = DuelDifficulty;

/** What a player chooses for a duel: only quiz and difficulty; length and time are fixed. */
export interface DuelSettings {
  readonly quizId: QuizId;
  readonly difficulty: DifficultyId;
}

export const DEFAULT_SETTINGS: DuelSettings = {
  quizId: "flags",
  difficulty: DEFAULT_DUEL_DIFFICULTY,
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
  /** Who took a hint in this round, with or without answering. */
  readonly hints: { readonly me: boolean; readonly opponent: boolean };
}

export interface Scores {
  readonly me: number;
  readonly opponent: number;
}

/** No points for saved hints: the duel was not played to the end. */
export const NO_BONUS: Scores = { me: 0, opponent: 0 };
