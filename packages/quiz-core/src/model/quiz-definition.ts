import type { Rng } from "../ports/rng";
import type { Answer, AnswerModes } from "./answer";
import type { Level, Mix } from "./level";
import type { Question } from "./question";

/** Something that can be asked, e.g. a country. */
export interface QuizItem {
  readonly id: string;
  readonly level: Level;
}

/** Settings for building the questions of one duel or session. */
export interface QuestionConfig {
  readonly count: number;
  readonly mix: Mix;
  readonly answerModes: AnswerModes;
}

/** A quiz module (flags, map, ...). Pure logic, runs on the server and in the browser. */
export interface QuizDefinition<TItem extends QuizItem = QuizItem, TPrompt = unknown> {
  readonly id: string;
  readonly items: readonly TItem[];
  /** Display name of an item's answer in the given language (option label, solution, hint). */
  itemName(id: string, locale: string): string;
  /** Builds the opaque prompt payload for an item. Must not be needed to reveal the solution. */
  prompt(item: TItem, rng: Rng): TPrompt;
  buildQuestions(config: QuestionConfig, rng: Rng): Question<TPrompt>[];
  /** True if the answer is correct. `locale` is informational; names in all languages count. */
  check(question: Question<TPrompt>, answer: Answer, locale: string): boolean;
}
