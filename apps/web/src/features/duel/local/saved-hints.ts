import { hintBonus } from "@quizzme/quiz-core";
import type { RoundResult, Scores } from "@/features/duel/types";

/** Points of both players for the hints they did not take, for a duel played to the end. */
export function savedHints(results: readonly RoundResult[]): Scores {
  const bonus = (who: keyof Scores) => hintBonus(results.filter(({ hints }) => hints[who]).length);
  return { me: bonus("me"), opponent: bonus("opponent") };
}
