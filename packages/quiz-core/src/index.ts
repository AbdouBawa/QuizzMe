// Public API of @quizzme/quiz-core: pure quiz logic without React, browser APIs or Convex.
export { DEFAULT_MIX, LEVELS, isLevel, type Level, type Mix } from "./model/level";
export { DUEL_DEFAULTS } from "./model/duel-defaults";
export {
  DEFAULT_ANSWER_MODES,
  type Answer,
  type AnswerMode,
  type AnswerModes,
} from "./model/answer";
export { toPublicQuestion, type PublicQuestion, type Question } from "./model/question";
export type { QuestionConfig, QuizDefinition, QuizItem } from "./model/quiz-definition";
export { buildQuestions, type BuildQuestionsInput } from "./questions/build-questions";
export { fitToAvailable, splitByMix, type LevelCounts } from "./questions/mix";
export { normalize } from "./answer/normalize";
export { damerauLevenshtein } from "./answer/distance";
export {
  createNameIndex,
  typoTolerance,
  type NameEntry,
  type NameIndex,
  type SearchHit,
} from "./answer/name-index";
export { checkAnswer } from "./answer/check";
export { CORRECT_POINTS, MAX_TIME_BONUS, scoreAnswer, type ScoreInput } from "./scoring/score";
export { createSeededRng, randomInt, shuffle, type Rng } from "./ports/rng";
export { createFixedClock, type Clock } from "./ports/clock";
export type { ProgressStore, ReviewItem } from "./ports/progress-store";
