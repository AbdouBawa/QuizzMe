import { countryName, countryNameEntries, type Country } from "@quizzme/geo-data";
import {
  createNameIndex,
  type NameIndex,
  type PublicQuestion,
  type QuizDefinition,
} from "@quizzme/quiz-core";
import { flagsQuiz } from "@quizzme/quiz-flags";
import { flagsView, isFlagViewPrompt } from "@quizzme/quiz-flags/view";
import type { ComponentType } from "react";

/** Props of a quiz prompt component: the open question and a neutral accessible label. */
export interface PromptProps<P = unknown> {
  readonly question: PublicQuestion<P>;
  readonly label: string;
}

/** How a quiz is shown (from the quiz package's view entry). */
export interface QuizView<P> {
  readonly quizId: string;
  readonly Prompt: ComponentType<PromptProps<P>>;
  /** Small decorative picture for the quiz tile in the setup. */
  readonly Preview?: ComponentType;
}

/** An autocomplete suggestion, already localized. */
export interface Suggestion {
  readonly id: string;
  readonly label: string;
}

/** Everything the duel screens need about one quiz; the prompt type is erased here. */
export interface QuizEntry {
  readonly definition: QuizDefinition;
  readonly Prompt: ComponentType<PromptProps>;
  readonly Preview: ComponentType | null;
  itemLabel(id: string, locale: string): string;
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
  definition: QuizDefinition<Country>,
  view: QuizView<P>,
  isPrompt: (prompt: unknown) => prompt is P,
): QuizEntry {
  return {
    definition,
    Prompt: erasePrompt(view, isPrompt),
    Preview: view.Preview ?? null,
    itemLabel: (id, locale) => countryName(id, locale),
    search: countrySearch,
  };
}

export const QUIZ_REGISTRY = {
  flags: countryEntry(flagsQuiz, flagsView, isFlagViewPrompt),
} as const satisfies Record<string, QuizEntry>;

export type QuizId = keyof typeof QUIZ_REGISTRY;

export const QUIZ_IDS = Object.keys(QUIZ_REGISTRY).filter(isQuizId);

export function isQuizId(value: string): value is QuizId {
  return Object.hasOwn(QUIZ_REGISTRY, value);
}

export function getQuizEntry(id: QuizId): QuizEntry {
  return QUIZ_REGISTRY[id];
}
