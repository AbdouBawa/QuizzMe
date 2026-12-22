import { randomInt, type Level, type Question, type Rng } from "@quizzme/quiz-core";

/** How strong the bot plays at one duel difficulty. */
export interface BotProfile {
  /** Chance of a correct answer. */
  readonly accuracy: number;
  /** The bot answers between these shares of the round time. */
  readonly minShare: number;
  readonly maxShare: number;
  /** Chance that the bot takes a hint in a round. */
  readonly hintChance: number;
}

/**
 * The bot gets more accurate and faster with the chosen duel difficulty. It answers within the
 * first half of the round, so nobody sits waiting for it.
 */
export const BOT_PROFILES: Readonly<Record<Level, BotProfile>> = {
  easy: { accuracy: 0.5, minShare: 0.25, maxShare: 0.45, hintChance: 0.4 },
  medium: { accuracy: 0.7, minShare: 0.2, maxShare: 0.38, hintChance: 0.25 },
  hard: { accuracy: 0.85, minShare: 0.15, maxShare: 0.33, hintChance: 0.1 },
};

/** What the bot will do in one round, decided when the round is built. */
export interface BotPlan {
  /** The item the bot picks (the solution if it is right). */
  readonly itemId: string;
  readonly correct: boolean;
  readonly elapsedMs: number;
}

function wrongPick(rng: Rng, question: Question, itemIds: readonly string[]): string {
  const pool = (question.options ?? itemIds).filter((id) => id !== question.itemId);
  return pool[randomInt(rng, pool.length)] ?? question.itemId;
}

/** Plans the bot's answer for one round at the given duel difficulty. */
export function planBot(
  rng: Rng,
  question: Question,
  itemIds: readonly string[],
  limitMs: number,
  difficulty: Level,
): BotPlan {
  const profile = BOT_PROFILES[difficulty];
  const correct = rng.next() < profile.accuracy;
  const share = profile.minShare + rng.next() * (profile.maxShare - profile.minShare);
  const itemId = correct ? question.itemId : wrongPick(rng, question, itemIds);
  return { itemId, correct: itemId === question.itemId, elapsedMs: Math.round(limitMs * share) };
}
