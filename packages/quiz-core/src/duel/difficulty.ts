// Duel difficulty presets chosen when a duel is created: level mix plus answer mode per level.
import type { AnswerModes } from "../model/answer";
import type { Mix } from "../model/level";

export type DuelDifficulty = "leicht" | "mittel" | "schwer";

export const DUEL_DIFFICULTIES: readonly DuelDifficulty[] = ["leicht", "mittel", "schwer"];

export const DEFAULT_DUEL_DIFFICULTY: DuelDifficulty = "mittel";

export interface QuestionSettings {
  readonly mix: Mix;
  readonly answerModes: AnswerModes;
}

const allLevels = (mode: AnswerModes["easy"]): AnswerModes => ({
  easy: mode,
  medium: mode,
  hard: mode,
});

/** leicht: 4 options, mostly easy items; mittel: 6 options; schwer: typing only, mostly hard. */
export const DUEL_PRESETS: Readonly<Record<DuelDifficulty, QuestionSettings>> = {
  leicht: {
    mix: { easy: 60, medium: 30, hard: 10 },
    answerModes: allLevels({ kind: "choice", optionCount: 4 }),
  },
  mittel: {
    mix: { easy: 40, medium: 30, hard: 30 },
    answerModes: allLevels({ kind: "choice", optionCount: 6 }),
  },
  schwer: {
    mix: { easy: 20, medium: 30, hard: 50 },
    answerModes: allLevels({ kind: "type" }),
  },
};
