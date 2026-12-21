// Duel difficulty presets chosen when a duel is created: level mix plus answer mode per level.
import type { AnswerModes } from "../model/answer";
import type { Level, Mix } from "../model/level";

/** The difficulty of a duel; same ids as the item levels (labels: Leicht / Mittel / Schwer). */
export type DuelDifficulty = Level;

export const DUEL_DIFFICULTIES: readonly DuelDifficulty[] = ["easy", "medium", "hard"];

export const DEFAULT_DUEL_DIFFICULTY: DuelDifficulty = "medium";

export interface QuestionSettings {
  readonly mix: Mix;
  readonly answerModes: AnswerModes;
}

const allLevels = (mode: AnswerModes["easy"]): AnswerModes => ({
  easy: mode,
  medium: mode,
  hard: mode,
});

/** The one preset table. Easy: 4 options, mostly easy items; medium: 6 options; hard: typing only, mostly hard. */
export const DUEL_PRESETS: Readonly<Record<DuelDifficulty, QuestionSettings>> = {
  easy: {
    mix: { easy: 60, medium: 30, hard: 10 },
    answerModes: allLevels({ kind: "choice", optionCount: 4 }),
  },
  medium: {
    mix: { easy: 40, medium: 30, hard: 30 },
    answerModes: allLevels({ kind: "choice", optionCount: 6 }),
  },
  hard: {
    mix: { easy: 20, medium: 30, hard: 50 },
    answerModes: allLevels({ kind: "type" }),
  },
};
