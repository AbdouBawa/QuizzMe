import {
  countryName,
  countryNameEntries,
  getCountry,
  type Continent,
  type Country,
} from "@quizzme/geo-data";
import {
  capitalName,
  capitalNameIndex,
  capitalsQuiz,
  isCapitalPrompt,
} from "@quizzme/quiz-capitals";
import { capitalsView } from "@quizzme/quiz-capitals/view";
import { cityName, cityNameIndex, citiesQuiz, getCity } from "@quizzme/quiz-cities";
import {
  CitiesPreview,
  CityQuestionPrompt,
  isCityViewPrompt,
  preloadCityMap,
} from "@quizzme/quiz-cities/view";
import {
  createNameIndex,
  type NameIndex,
  type PublicQuestion,
  type QuizDefinition,
} from "@quizzme/quiz-core";
import { flagsQuiz } from "@quizzme/quiz-flags";
import { flagsView, isFlagViewPrompt } from "@quizzme/quiz-flags/view";
import { mapQuiz } from "@quizzme/quiz-map";
import { isMapViewPrompt, mapView } from "@quizzme/quiz-map/view";
import { useTranslations } from "next-intl";
import type { ComponentType } from "react";

/** Props of a quiz prompt component: the open question and a neutral accessible label. */
export interface PromptProps<P = unknown> {
  readonly question: PublicQuestion<P>;
  readonly label: string;
  /** Name of the solution once it may be shown; only views that write it on the picture use it. */
  readonly solutionLabel?: string | null;
}

/** How a quiz is shown (from the quiz package's view entry). */
export interface QuizView<P> {
  readonly quizId: string;
  readonly Prompt: ComponentType<PromptProps<P>>;
  /** Small decorative picture for the quiz tile in the setup. */
  readonly Preview?: ComponentType;
  /** Loads what the first question needs, if that takes a moment. */
  readonly preload?: () => Promise<unknown>;
}

/** An autocomplete suggestion, already localized. */
export interface Suggestion {
  readonly id: string;
  readonly label: string;
}

export type QuizMessages = "QuizFlags" | "QuizMap" | "QuizCapitals" | "QuizCities";

/** Everything the duel screens need about one quiz; the prompt type is erased here. */
export interface QuizEntry {
  /**
   * Messages namespace with this quiz's texts: `question` (heading above the answers),
   * `typeLabel` (label of the typing field) and `promptLabel` (neutral accessible label).
   */
  readonly messages: QuizMessages;
  readonly definition: QuizDefinition;
  readonly Prompt: ComponentType<PromptProps>;
  readonly Preview: ComponentType | null;
  /** Starts loading what the prompt needs, so the first question shows at once. */
  readonly preload: () => void;
  /** Accessible label of the prompt: the neutral text unless the quiz names the question's subject. */
  promptLabel(question: PublicQuestion, locale: string, neutral: string): string;
  itemLabel(id: string, locale: string): string;
  /** Part of the world an item belongs to; null if unknown. */
  continentOf(id: string): Continent | null;
  search(input: string, locale: string, limit: number): Suggestion[];
}

/** Wraps a typed prompt component so it accepts any prompt and checks it with a guard. */
function erasePrompt<P>(
  view: QuizView<P>,
  isPrompt: (prompt: unknown) => prompt is P,
): ComponentType<PromptProps> {
  const Typed = view.Prompt;
  function ErasedPrompt({ question, label }: PromptProps) {
    const { prompt } = question;
    if (!isPrompt(prompt)) return null;
    return <Typed question={{ ...question, prompt }} label={label} />;
  }
  ErasedPrompt.displayName = `Prompt(${view.quizId})`;
  return ErasedPrompt;
}

const noop = () => {
  // Nothing to load ahead.
};

/** A failed preload is not an error yet: the prompt tries again and reports it. */
const preloadOf = ({ preload }: Pick<QuizView<never>, "preload">): (() => void) =>
  preload === undefined
    ? noop
    : () => {
        preload().catch(noop);
      };

const continentOf = (id: string): Continent | null => getCountry(id)?.continent ?? null;

let countryNames: NameIndex | undefined;

function countrySearch(input: string, locale: string, limit: number): Suggestion[] {
  countryNames ??= createNameIndex(countryNameEntries());
  // One suggestion per country, always shown in the current language (not the matched alias).
  return countryNames.search(input, limit).map((hit) => ({
    id: hit.id,
    label: countryName(hit.id, locale),
  }));
}

/** A quiz whose items are countries. */
function countryEntry<P>(
  messages: QuizMessages,
  definition: QuizDefinition<Country>,
  view: QuizView<P>,
  isPrompt: (prompt: unknown) => prompt is P,
): QuizEntry {
  return {
    messages,
    definition,
    Prompt: erasePrompt(view, isPrompt),
    Preview: view.Preview ?? null,
    preload: preloadOf(view),
    promptLabel: (_question, _locale, neutral) => neutral,
    itemLabel: (id, locale) => definition.itemName(id, locale),
    continentOf,
    search: countrySearch,
  };
}

/** Capitals: items are countries, but answers (options, typing, suggestions) are capital names. */
const capitalsEntry: QuizEntry = {
  messages: "QuizCapitals",
  definition: capitalsQuiz,
  Prompt: erasePrompt(capitalsView, isCapitalPrompt),
  Preview: capitalsView.Preview,
  preload: noop,
  // The prompt shows the country, so its label is the localized country name.
  promptLabel: ({ prompt }, locale, neutral) =>
    isCapitalPrompt(prompt) ? countryName(prompt.countryId, locale) : neutral,
  itemLabel: (id, locale) => capitalsQuiz.itemName(id, locale),
  continentOf,
  search: (input, locale, limit) =>
    capitalNameIndex()
      .search(input, limit)
      .map((hit) => ({ id: hit.id, label: capitalName(hit.id, locale) })),
};

/** The city map with the labels of its zoom buttons in the player's language. */
function CitiesPrompt({ question, label, solutionLabel = null }: PromptProps) {
  const t = useTranslations("QuizCities");
  const { prompt } = question;
  if (!isCityViewPrompt(prompt)) return null;
  return (
    <CityQuestionPrompt
      question={{ ...question, prompt }}
      label={label}
      solutionLabel={solutionLabel}
      zoomLabels={{ zoomIn: t("zoomIn"), zoomOut: t("zoomOut") }}
    />
  );
}

/** Cities: own items and names; the part of the world comes from the city's country. */
const citiesEntry: QuizEntry = {
  messages: "QuizCities",
  definition: citiesQuiz,
  Prompt: CitiesPrompt,
  Preview: CitiesPreview,
  preload: preloadOf({ preload: preloadCityMap }),
  promptLabel: (_question, _locale, neutral) => neutral,
  itemLabel: cityName,
  continentOf: (id) => continentOf(getCity(id)?.country ?? ""),
  search: (input, locale, limit) =>
    cityNameIndex()
      .search(input, limit)
      .map((hit) => ({ id: hit.id, label: cityName(hit.id, locale) })),
};

export const QUIZ_REGISTRY = {
  flags: countryEntry("QuizFlags", flagsQuiz, flagsView, isFlagViewPrompt),
  map: countryEntry("QuizMap", mapQuiz, mapView, isMapViewPrompt),
  capitals: capitalsEntry,
  cities: citiesEntry,
} as const satisfies Record<string, QuizEntry>;

export type QuizId = keyof typeof QUIZ_REGISTRY;

export const QUIZ_IDS = Object.keys(QUIZ_REGISTRY).filter(isQuizId);

export function isQuizId(value: string): value is QuizId {
  return Object.hasOwn(QUIZ_REGISTRY, value);
}

export function getQuizEntry(id: QuizId): QuizEntry {
  return QUIZ_REGISTRY[id];
}
