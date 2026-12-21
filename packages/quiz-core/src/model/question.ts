import type { AnswerMode } from "./answer";
import type { Level } from "./level";

/**
 * A question with its solution (server side only).
 * `prompt` is an opaque, quiz-defined payload (e.g. a flag asset); `options` are item ids
 * in random order (null for typed answers). The view localizes the ids.
 */
export interface Question<TPrompt = unknown> {
  readonly index: number;
  readonly itemId: string;
  readonly level: Level;
  readonly mode: AnswerMode;
  readonly prompt: TPrompt;
  readonly options: readonly string[] | null;
}

/** What the client sees during an open round: no solution. */
export interface PublicQuestion<TPrompt = unknown> {
  readonly index: number;
  readonly level: Level;
  readonly mode: AnswerMode;
  readonly prompt: TPrompt;
  readonly options: readonly string[] | null;
}

/** The only way to turn a Question into a PublicQuestion: copies an explicit allowlist of fields. */
export function toPublicQuestion<TPrompt>(question: Question<TPrompt>): PublicQuestion<TPrompt> {
  return {
    index: question.index,
    level: question.level,
    mode: question.mode,
    prompt: question.prompt,
    options: question.options === null ? null : [...question.options],
  };
}
