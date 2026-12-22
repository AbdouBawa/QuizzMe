// Turns the live state from the server into what the shared question screen shows.
import type { Answer } from "@quizzme/quiz-core";
import type { MemberState } from "@/convex/duel-client";
import { NO_ANSWER, type OwnAnswerState } from "@/features/duel/question/own-answer";
import type { PlayerAnswer, RoundResult, Scores } from "@/features/duel/types";

export const opponentName = ({ opponent }: MemberState): string => opponent?.name ?? "";

export const scoresOf = ({ me, opponent }: MemberState): Scores => ({
  me: me.score,
  opponent: opponent?.score ?? 0,
});

type Round = NonNullable<MemberState["round"]>;
type ServerAnswer = NonNullable<Round["result"]>["mine"];

/** The pick of this browser that the server may not have confirmed yet. */
export interface PendingAnswer {
  readonly roundIndex: number;
  readonly answer: Answer;
}

/** While the round is open only the pick is shown, never whether it is right. */
export function ownState(duel: MemberState, pending: PendingAnswer | null): OwnAnswerState {
  const { round } = duel;
  if (round === null) return NO_ANSWER;
  const mine = pending?.roundIndex === round.index ? pending.answer : null;
  const answer = duel.myAnswer ?? mine;
  return answer === null ? NO_ANSWER : { kind: "locked", answer };
}

// The screen does not show the time taken, and the live state does not send it.
const toPlayerAnswer = (result: ServerAnswer): PlayerAnswer | null =>
  result === null ? null : { ...result, elapsedMs: 0 };

/** Solution and both answers of the current round, once the server has closed it. */
export function revealOf({ round }: MemberState): RoundResult | null {
  if (!round?.result || !round.question) return null;
  return {
    index: round.index,
    itemId: round.result.solutionItemId,
    level: round.question.level,
    me: toPlayerAnswer(round.result.mine),
    opponent: toPlayerAnswer(round.result.theirs),
    hints: { me: round.myHint !== null, opponent: round.opponentHintUsed },
  };
}
