import { countries, type Country } from "@quizzme/geo-data";
import {
  buildQuestions,
  checkAnswer,
  createNameIndex,
  type NameIndex,
  type QuizDefinition,
} from "@quizzme/quiz-core";
import { capitalName, capitalNameEntries } from "./capitals";

/**
 * Prompt of a capital question: the country whose capital is asked (ISO alpha-2, upper case).
 * The id equals the solution's item id, but the answer is the capital's name, not the country.
 */
export interface CapitalPrompt {
  readonly kind: "capital";
  readonly countryId: string;
}

export const CAPITALS_QUIZ_ID = "capitals";

export function isCapitalPrompt(prompt: unknown): prompt is CapitalPrompt {
  return (
    typeof prompt === "object" &&
    prompt !== null &&
    "kind" in prompt &&
    prompt.kind === "capital" &&
    "countryId" in prompt &&
    typeof prompt.countryId === "string"
  );
}

let nameIndex: NameIndex | undefined;

/** Built on first use: all capital names and aliases in every language. */
export function capitalNameIndex(): NameIndex {
  nameIndex ??= createNameIndex(capitalNameEntries());
  return nameIndex;
}

const capitalPrompt = (item: Country): CapitalPrompt => ({ kind: "capital", countryId: item.id });

/** The capitals quiz: show a country, name its capital. Options are country ids. */
export const capitalsQuiz: QuizDefinition<Country, CapitalPrompt> = {
  id: CAPITALS_QUIZ_ID,
  items: countries,
  itemName: capitalName,
  prompt: capitalPrompt,
  buildQuestions: (config, rng) =>
    // Wrong options are capitals of the same continent, which are easier to mix up.
    buildQuestions({
      items: countries,
      config,
      rng,
      prompt: capitalPrompt,
      group: (item) => item.continent,
    }),
  check: (question, answer) => checkAnswer(question, answer, capitalNameIndex()),
};
