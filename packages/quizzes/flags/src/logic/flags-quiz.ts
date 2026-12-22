import { countries, countryName, countryNameEntries, type Country } from "@quizzme/geo-data";
import {
  buildQuestion,
  buildQuestions,
  checkAnswer,
  createNameIndex,
  type NameIndex,
  type QuestionSources,
  type QuizDefinition,
} from "@quizzme/quiz-core";
import { similarFlags } from "./similar-flags";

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

const byContinent = (item: Country): string => item.continent;

const sources: QuestionSources<Country, FlagPrompt> = {
  items: countries,
  prompt: flagPrompt,
  similar: similarFlags,
  group: byContinent,
};

/** The flags quiz: show a flag, name the country. Wrong options are look-alike flags. */
export const flagsQuiz: QuizDefinition<Country, FlagPrompt> = {
  id: FLAGS_QUIZ_ID,
  items: countries,
  itemName: countryName,
  prompt: flagPrompt,
  buildQuestions: (config, rng) => buildQuestions({ ...sources, config, rng }),
  buildQuestion: (request, rng) => buildQuestion(sources, request, rng),
  check: (question, answer) => checkAnswer(question, answer, names()),
};
