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
import { isOnMap } from "./map-countries";
import { mapNeighbors } from "./map-neighbors";

/** Prompt of a map question: the country to highlight (ISO alpha-2, upper case). */
export interface MapPrompt {
  readonly kind: "map";
  readonly countryId: string;
}

export const MAP_QUIZ_ID = "map";

export function isMapPrompt(prompt: unknown): prompt is MapPrompt {
  return (
    typeof prompt === "object" &&
    prompt !== null &&
    "kind" in prompt &&
    prompt.kind === "map" &&
    "countryId" in prompt &&
    typeof prompt.countryId === "string"
  );
}

let nameIndex: NameIndex | undefined;

/** Built on first use: all country names and aliases in every language. */
function names(): NameIndex {
  nameIndex ??= createNameIndex(countryNameEntries());
  return nameIndex;
}

/** Only countries with a shape on the world map can be asked. */
const mapCountries: readonly Country[] = countries.filter((country) => isOnMap(country.id));

const mapPrompt = (item: Country): MapPrompt => ({ kind: "map", countryId: item.id });

const byContinent = (item: Country): string => item.continent;

const sources: QuestionSources<Country, MapPrompt> = {
  items: mapCountries,
  prompt: mapPrompt,
  similar: mapNeighbors,
  group: byContinent,
};

/** The map quiz: highlight a country on the world map, name it. Wrong options are neighbors. */
export const mapQuiz: QuizDefinition<Country, MapPrompt> = {
  id: MAP_QUIZ_ID,
  items: mapCountries,
  itemName: countryName,
  prompt: mapPrompt,
  buildQuestions: (config, rng) => buildQuestions({ ...sources, config, rng }),
  buildQuestion: (request, rng) => buildQuestion(sources, request, rng),
  check: (question, answer) => checkAnswer(question, answer, names()),
};
