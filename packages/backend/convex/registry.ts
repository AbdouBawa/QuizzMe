// Quizzes the duel can play, adapted to what the server needs: questions rebuilt from a seed,
// a client-safe prompt (WirePrompt) and a per-question answer check.
import {
  createHint,
  createSeededRng,
  toPublicQuestion,
  type Answer,
  type Hint,
  type PublicQuestion,
  type Question,
  type QuestionSettings,
} from "@quizzme/quiz-core";
import { flagsQuiz, type FlagPrompt } from "@quizzme/quiz-flags";
import { FLAG_ASSETS } from "./assets";

export type QuizId = "flags";

/** Prompt as sent to clients. Flags: an opaque asset id, never the country code (ADR-0015). */
export interface WirePrompt {
  readonly kind: "flag-asset";
  readonly asset: string;
}

/** One duel question on the server: solution, public part and answer check. */
export interface DuelQuestion {
  readonly itemId: string;
  readonly publicQuestion: PublicQuestion<WirePrompt>;
  check(answer: Answer): boolean;
  /** The hint of this question; the locale picks the language of a first letter. */
  hint(locale: string): Hint;
}

export function flagAssetId(code: string): string {
  const asset = FLAG_ASSETS[code.toUpperCase()];
  if (asset === undefined) throw new Error(`No flag asset for ${code}`);
  return asset;
}

const toFlagWire = (prompt: FlagPrompt): WirePrompt => ({
  kind: "flag-asset",
  asset: flagAssetId(prompt.code),
});

function toDuelQuestion(question: Question<FlagPrompt>, seed: number): DuelQuestion {
  return {
    itemId: question.itemId,
    publicQuestion: toPublicQuestion({ ...question, prompt: toFlagWire(question.prompt) }),
    // Names in every language count, so the locale is informational only.
    check: (answer) => flagsQuiz.check(question, answer, "en"),
    hint: (locale) => createHint(question, flagsQuiz.itemName(question.itemId, locale), seed),
  };
}

type QuestionSource = (seed: number, count: number, settings: QuestionSettings) => DuelQuestion[];

const QUIZZES: Readonly<Record<QuizId, QuestionSource>> = {
  flags: (seed, count, settings) =>
    flagsQuiz
      .buildQuestions({ count, ...settings }, createSeededRng(seed))
      .map((question) => toDuelQuestion(question, seed)),
};

/** What fixes the questions of a duel (a subset of the duel document). */
export interface DuelSpec {
  readonly quizId: QuizId;
  readonly seed: number;
  readonly config: { readonly roundCount: number };
  readonly settings: QuestionSettings;
}

/** The questions of a duel. The same spec always gives the same questions. */
export function duelQuestions(duel: DuelSpec): DuelQuestion[] {
  return QUIZZES[duel.quizId](duel.seed, duel.config.roundCount, duel.settings);
}

/** One question by round index; throws if the duel has fewer questions. */
export function duelQuestion(duel: DuelSpec, index: number): DuelQuestion {
  const question = duelQuestions(duel)[index];
  if (question === undefined) throw new Error(`No question ${String(index)}`);
  return question;
}
