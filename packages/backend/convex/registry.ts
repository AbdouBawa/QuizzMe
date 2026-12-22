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
  type QuizDefinition,
  type QuizItem,
} from "@quizzme/quiz-core";
import { capitalsQuiz, type CapitalPrompt } from "@quizzme/quiz-capitals";
import { citiesQuiz, getCity, type CityPointPrompt, type CityPrompt } from "@quizzme/quiz-cities";
import { flagsQuiz, type FlagPrompt } from "@quizzme/quiz-flags";
import { mapQuiz, mapShapeRef, type MapPrompt } from "@quizzme/quiz-map";
import { FLAG_ASSETS } from "./assets";
import type { QuizId } from "./validators";

/**
 * Prompt as sent to clients. Flags: an opaque asset id, never the country code (ADR-0015).
 * Map: the number of the marked shape, never the country id. Capitals: the country, because it is
 * the question itself (ADR-0019). Cities: the position of the marker, never the city (ADR-0022).
 */
export type WirePrompt =
  | { readonly kind: "flag-asset"; readonly asset: string }
  | { readonly kind: "map-shape"; readonly shape: string }
  | CapitalPrompt
  | CityPointPrompt;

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

function toMapWire(prompt: MapPrompt): WirePrompt {
  const shape = mapShapeRef(prompt.countryId);
  if (shape === undefined) throw new Error(`No map shape for ${prompt.countryId}`);
  return { kind: "map-shape", shape };
}

const toCapitalWire = ({ countryId }: CapitalPrompt): WirePrompt => ({
  kind: "capital",
  countryId,
});

function toCityWire({ cityId }: CityPrompt): WirePrompt {
  const city = getCity(cityId);
  if (city === undefined) throw new Error(`No city ${cityId}`);
  return { kind: "city-point", lon: city.lon, lat: city.lat };
}

type QuestionSource = (seed: number, count: number, settings: QuestionSettings) => DuelQuestion[];

/** Adapts a quiz: same questions for the same seed, with the prompt a client may see. */
function sourceOf<I extends QuizItem, P>(
  quiz: QuizDefinition<I, P>,
  toWire: (prompt: P) => WirePrompt,
): QuestionSource {
  const toDuelQuestion = (question: Question<P>, seed: number): DuelQuestion => ({
    itemId: question.itemId,
    publicQuestion: toPublicQuestion({ ...question, prompt: toWire(question.prompt) }),
    // Names in every language count, so the locale is informational only.
    check: (answer) => quiz.check(question, answer, "en"),
    hint: (locale) => createHint(question, quiz.itemName(question.itemId, locale), seed),
  });
  return (seed, count, settings) =>
    quiz
      .buildQuestions({ count, ...settings }, createSeededRng(seed))
      .map((question) => toDuelQuestion(question, seed));
}

const QUIZZES: Readonly<Record<QuizId, QuestionSource>> = {
  flags: sourceOf(flagsQuiz, toFlagWire),
  map: sourceOf(mapQuiz, toMapWire),
  capitals: sourceOf(capitalsQuiz, toCapitalWire),
  cities: sourceOf(citiesQuiz, toCityWire),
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
