import { countries, countryNameEntries, type Country } from "@quizzme/geo-data";
import {
  buildQuestions,
  checkAnswer,
  createNameIndex,
  type NameIndex,
  type QuizDefinition,
} from "@quizzme/quiz-core";

/** Prompt of a flag question: the flag asset code (ISO alpha-2, lower case). */
export interface FlagPrompt {
  readonly kind: "flag";
  readonly code: string;
}

export const FLAGS_QUIZ_ID = "flags";

export function isFlagPrompt(prompt: unknown): prompt is FlagPrompt {
  return (
    typeof prompt === "object" &&
    prompt !== null &&
    "kind" in prompt &&
    prompt.kind === "flag" &&
    "code" in prompt &&
    typeof prompt.code === "string"
  );
}

let nameIndex: NameIndex | undefined;

/** Built on first use: all country names and aliases in every language. */
function names(): NameIndex {
  nameIndex ??= createNameIndex(countryNameEntries());
  return nameIndex;
}

const flagPrompt = (item: Country): FlagPrompt => ({ kind: "flag", code: item.id.toLowerCase() });

/** The flags quiz: show a flag, name the country. */
export const flagsQuiz: QuizDefinition<Country, FlagPrompt> = {
  id: FLAGS_QUIZ_ID,
  items: countries,
  prompt: flagPrompt,
  buildQuestions: (config, rng) =>
    buildQuestions({ items: countries, config, rng, prompt: flagPrompt }),
  check: (question, answer) => checkAnswer(question, answer, names()),
};
