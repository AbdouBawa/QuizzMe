import type { Answer } from "@quizzme/quiz-core";
import type { PlayerAnswer, RoundResult } from "@/features/duel/types";

/**
 * What the question screen knows about the own answer while the round is still open.
 * - "judged": local bot duel. The client holds the solution anyway, so the player sees right or
 *   wrong (and the points) immediately, while the bot is still thinking.
 * - "locked": online duel. Only the own pick is shown (neutral style). The server sends the
 *   solution only after the round closed, so correctness must never be shown before that.
 */
export type OwnAnswerState =
  | { readonly kind: "none" }
  | { readonly kind: "locked"; readonly answer: Answer }
  | { readonly kind: "judged"; readonly result: PlayerAnswer; readonly solutionId: string };

export const NO_ANSWER: OwnAnswerState = { kind: "none" };

/** After the round closed, the own answer is always judged (or none if there was no answer). */
export function ownAnswerFromReveal(reveal: RoundResult): OwnAnswerState {
  return reveal.me ? { kind: "judged", result: reveal.me, solutionId: reveal.itemId } : NO_ANSWER;
}

export function ownAnswer(state: OwnAnswerState): Answer | null {
  if (state.kind === "none") return null;
  return state.kind === "locked" ? state.answer : state.result.answer;
}
