import {
  buildQuestion,
  buildQuestions,
  checkAnswer,
  createNameIndex,
  type NameIndex,
  type QuestionSources,
  type QuizDefinition,
} from "@quizzme/quiz-core";
import { cities, citiesByDistance, cityName, cityNameEntries, getCity, type City } from "./cities";

/** Prompt of a local city question. */
export interface CityPrompt {
  readonly kind: "city";
  readonly cityId: string;
}

/** Prompt of an online duel: only where the marker is, never which city it is (ADR-0022). */
export interface CityPointPrompt {
  readonly kind: "city-point";
  readonly lon: number;
  readonly lat: number;
}

export const CITIES_QUIZ_ID = "cities";

export function isCityPrompt(prompt: unknown): prompt is CityPrompt {
  return (
    typeof prompt === "object" &&
    prompt !== null &&
    "kind" in prompt &&
    prompt.kind === "city" &&
    "cityId" in prompt &&
    typeof prompt.cityId === "string"
  );
}

let nameIndex: NameIndex | undefined;

/** Built on first use: all city names and aliases in every language. */
export function cityNameIndex(): NameIndex {
  nameIndex ??= createNameIndex(cityNameEntries());
  return nameIndex;
}

/** Wrong options closer than this could not be told apart from the marker. */
export const MIN_DISTRACTOR_KM = 150;
/** The wrong options come from this many of the nearest cities. */
const NEAREST = 8;

const similar = (id: string): string[] => {
  const city = getCity(id);
  if (city === undefined) return [];
  return citiesByDistance(city)
    .filter(({ km }) => km >= MIN_DISTRACTOR_KM)
    .slice(0, NEAREST)
    .map(({ city: other }) => other.id);
};

const cityPrompt = (item: City): CityPrompt => ({ kind: "city", cityId: item.id });

const sources: QuestionSources<City, CityPrompt> = {
  items: cities,
  prompt: cityPrompt,
  similar,
};

/** The city quiz: a point on the world map, name the city. Wrong options are cities nearby. */
export const citiesQuiz: QuizDefinition<City, CityPrompt> = {
  id: CITIES_QUIZ_ID,
  items: cities,
  itemName: cityName,
  prompt: cityPrompt,
  buildQuestions: (config, rng) => buildQuestions({ ...sources, config, rng }),
  buildQuestion: (request, rng) => buildQuestion(sources, request, rng),
  check: (question, answer) => checkAnswer(question, answer, cityNameIndex()),
};
