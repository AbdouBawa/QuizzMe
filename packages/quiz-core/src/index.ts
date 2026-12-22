// Public API of @quizzme/quiz-core: pure quiz logic without React, browser APIs or Convex.
export { DEFAULT_MIX, LEVELS, isLevel, type Level, type Mix } from "./model/level";
export {
  DEFAULT_ANSWER_MODES,
  type Answer,
  type AnswerMode,
  type AnswerModes,
} from "./model/answer";
export { toPublicQuestion, type PublicQuestion, type Question } from "./model/question";
export type {
  QuestionConfig,
  QuestionRequest,
  QuizDefinition,
  QuizItem,
} from "./model/quiz-definition";
export {
  buildQuestion,
  buildQuestions,
  type BuildQuestionsInput,
  type QuestionSources,
} from "./questions/build-questions";
export { pickDistractors, type DistractorSources } from "./questions/distractors";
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
export {
  HINTS_PER_DUEL,
  createHint,
  evaluateHintRequest,
  hintsLeft,
  type Hint,
  type HintRequestResult,
} from "./hint/hint";
export { CORRECT_POINTS, MAX_TIME_BONUS, scoreAnswer, type ScoreInput } from "./scoring/score";
export { createSeededRng, randomInt, shuffle, type Rng } from "./ports/rng";
export { createFixedClock, type Clock } from "./ports/clock";
export {
  DUEL_CONFIG,
  PLAYERS_PER_DUEL,
  afterClose,
  evaluateSubmission,
  scheduleRound,
  shouldCloseEarly,
  totals,
  winner,
  type AfterClose,
  type DuelConfig,
  type DuelPhase,
  type RoundStatus,
  type RoundTiming,
  type ScoredAnswer,
  type SubmissionInput,
  type SubmissionRejection,
  type SubmissionResult,
} from "./duel/duel-machine";
export {
  DEFAULT_DUEL_DIFFICULTY,
  DUEL_DIFFICULTIES,
  DUEL_PRESETS,
  type DuelDifficulty,
  type QuestionSettings,
} from "./duel/difficulty";
export {
  FIRST_BOX,
  LEARNED_BOX,
  isDue,
  isLearned,
  mainConfusion,
  practiceMode,
  review,
  type ReviewAnswer,
  type ReviewItem,
} from "./learn/review";
export {
  PRACTICE_COUNT,
  dueMistakes,
  openMistakes,
  pickMistakes,
  pickNewItems,
} from "./learn/selection";
export { confusions, weakestGroup, type Confusion, type WeakGroup } from "./learn/patterns";
export { answerPractice, isFirstTry, startPractice, type PracticeSession } from "./learn/session";
