// The hint ("Joker" in the app): at most one per question, only a few per player and duel.
import { withoutArabicArticle } from "../answer/arabic";
import { evaluateSubmission, type SubmissionInput } from "../duel/duel-machine";
import type { Question } from "../model/question";
import { createSeededRng, shuffle } from "../ports/rng";

export type Hint =
  | { readonly kind: "remove"; readonly removed: readonly string[] }
  | { readonly kind: "letter"; readonly letter: string };

/** How many hints a player may take in one duel. */
export const HINTS_PER_DUEL = 2;

export const hintsLeft = (used: number): number => Math.max(0, HINTS_PER_DUEL - used);

/** Points at the end of a duel for every hint that was not taken. */
export const UNUSED_HINT_BONUS = 100;

/** The bonus of a player who took `used` hints. Only for duels that were played to the end. */
export const hintBonus = (used: number): number => hintsLeft(used) * UNUSED_HINT_BONUS;

/**
 * The hint for a question. Choice (50:50): half of the options disappear, all wrong. Typed: the first letter of
 * `name`, the solution's display name in the player's language. Which options disappear depends
 * only on the duel's seed and the round, so browser and server agree, both players get the same
 * ones, and the random stream of the duel itself is left alone.
 */
export function createHint(question: Question, name: string, seed: number): Hint {
  const { mode } = question;
  switch (mode.kind) {
    case "choice": {
      const rng = createSeededRng(`${String(seed)}:hint:${String(question.index)}`);
      const options = question.options ?? [];
      const wrong = options.filter((id) => id !== question.itemId);
      const count = Math.floor(options.length / 2);
      return { kind: "remove", removed: shuffle(rng, wrong).slice(0, count) };
    }
    case "type": {
      // Nearly every second Arabic name starts with the article, so it would give nothing away.
      const first = withoutArabicArticle(name).codePointAt(0);
      return { kind: "letter", letter: first === undefined ? "" : String.fromCodePoint(first) };
    }
  }
}

export type HintRequestResult =
  { readonly ok: true } | { readonly ok: false; readonly reason: "answered" | "late" | "not-open" };

/** A hint is only given while the round is open, before the deadline and before answering. */
export function evaluateHintRequest(input: SubmissionInput): HintRequestResult {
  const verdict = evaluateSubmission(input);
  if (verdict.ok) return { ok: true };
  return { ok: false, reason: verdict.reason === "duplicate" ? "answered" : verdict.reason };
}
