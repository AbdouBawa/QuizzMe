import type { Level } from "./level";

/** How a question is answered: pick one of N options, or type the name. */
export type AnswerMode =
  { readonly kind: "choice"; readonly optionCount: number } | { readonly kind: "type" };

/** Answer mode per level. */
export type AnswerModes = Readonly<Record<Level, AnswerMode>>;

/** Default: easy = 4 options, medium = 3 options, hard = typing with autocomplete. */
export const DEFAULT_ANSWER_MODES: AnswerModes = {
  easy: { kind: "choice", optionCount: 4 },
  medium: { kind: "choice", optionCount: 3 },
  hard: { kind: "type" },
};

/** What a player submits. `itemId` for choice questions, free text for typed ones. */
export type Answer =
  | { readonly kind: "choice"; readonly itemId: string }
  | { readonly kind: "text"; readonly text: string };
