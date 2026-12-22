import type { PlayerAnswer } from "@/features/duel/types";
import { botAnswer, judge, type LocalDuelState } from "./local-duel-reducer";

/** The saved parts that must not be believed blindly: anyone can edit them in the browser. */
type Claimed = Pick<
  LocalDuelState,
  "phase" | "round" | "roundStartedAt" | "revealStartedAt" | "me" | "hint" | "results"
>;

/**
 * Puts saved progress on top of a freshly built duel. Points, right/wrong and everything the bot
 * did are worked out again instead of taken from the storage. Null if a time lies in the future
 * (that would give extra time) or before the start of the duel.
 */
export function recheck(fresh: LocalDuelState, saved: Claimed, now: number): LocalDuelState | null {
  const { phase, round, roundStartedAt, revealStartedAt, hint } = saved;
  if (roundStartedAt > now || revealStartedAt > now) return null;
  if (roundStartedAt < fresh.roundStartedAt) return null;
  const mine = (index: number, claimed: PlayerAnswer | null): PlayerAnswer | null => {
    const question = fresh.questions[index];
    if (!question || !claimed || claimed.elapsedMs < 0) return null;
    return judge(fresh, question, claimed.answer, claimed.elapsedMs);
  };
  const bots = (index: number): PlayerAnswer | null => {
    const plan = fresh.botPlans[index];
    return plan ? botAnswer(plan, fresh.limitMs) : null;
  };
  const results = saved.results.map((result, index) => ({
    ...result,
    level: fresh.questions[index]?.level ?? result.level,
    me: mine(index, result.me),
    opponent: bots(index),
    hints: { me: result.hints.me, opponent: fresh.botHints[index] ?? false },
  }));
  return {
    ...fresh,
    phase,
    round,
    roundStartedAt,
    revealStartedAt,
    hint,
    results,
    me: mine(round, saved.me),
    // In an open round the clock lets the bot answer again at the right moment.
    opponent: phase === "question" ? null : bots(round),
  };
}
