// Turns the two views from the server into what the screens show (pure functions).
import type { Answer, Hint } from "@quizzme/quiz-core";
import type { PartyBoard, PartyMe, PartyPlayer } from "@/convex/party-client";
import { NO_ANSWER, ownAnswer, type OwnAnswerState } from "@/features/duel/question/own-answer";

/** The pick of this browser that the server may not have confirmed yet. */
export interface PendingAnswer {
  readonly roundIndex: number;
  readonly answer: Answer;
}

type Round = NonNullable<PartyBoard["round"]>;
type MyRound = NonNullable<PartyMe["round"]>;

/** While the round is open only the pick is shown, never whether it is right. */
function ownAnswerState(
  { index, solutionItemId }: Round,
  mine: MyRound | null,
  pending: PendingAnswer | null,
): OwnAnswerState {
  const confirmed = mine?.answer ?? null;
  if (solutionItemId === null) {
    const picked = pending?.roundIndex === index ? pending.answer : null;
    const answer = confirmed ?? picked;
    return answer === null ? NO_ANSWER : { kind: "locked", answer };
  }
  const result = mine?.result ?? null;
  if (confirmed === null || result === null) return NO_ANSWER;
  return {
    kind: "judged",
    result: { ...result, answer: confirmed, elapsedMs: 0 },
    solutionId: solutionItemId,
  };
}

/** What one player sees of a round. */
export interface RoundView {
  readonly own: OwnAnswerState;
  readonly answer: Answer | null;
  readonly hint: Hint | null;
  readonly closed: boolean;
  /** Joined during this question, so there is no own answer. */
  readonly watching: boolean;
  /** No answer and no joker (any more). */
  readonly locked: boolean;
}

export function roundViewOf(me: PartyMe, round: Round, pending: PendingAnswer | null): RoundView {
  const mine = me.round?.index === round.index ? me.round : null;
  const own = ownAnswerState(round, mine, pending);
  const answer = ownAnswer(own);
  const closed = round.status === "closed";
  const watching = me.firstRound > round.index && answer === null;
  const locked = closed || watching || answer !== null;
  return { own, answer, hint: mine?.hint ?? null, closed, watching, locked };
}

export const totalOf = ({ score, hintBonus }: PartyPlayer): number => score + hintBonus;

/**
 * A name for every seat. Players with the same name get a number in the order they came, the same
 * one for everybody who looks.
 */
export function namesOf(players: readonly PartyPlayer[]): ReadonlyMap<number, string> {
  const used = new Map<string, number>();
  const names = new Map<number, string>();
  for (const { seat, name } of players.toSorted((a, b) => a.seat - b.seat)) {
    const count = (used.get(name) ?? 0) + 1;
    used.set(name, count);
    names.set(seat, count === 1 ? name : `${name} (${String(count)})`);
  }
  return names;
}

const STRIP_SIZE = 4;

/** The best players for the narrow strip, always with the own place. */
export function stripPlayers(players: readonly PartyPlayer[], mySeat: number): PartyPlayer[] {
  const best = players.slice(0, STRIP_SIZE);
  const mine = players.find(({ seat }) => seat === mySeat);
  if (mine === undefined || best.includes(mine)) return best;
  return [...best.slice(0, STRIP_SIZE - 1), mine];
}

/** Players who took part in the game; whoever came after the last question did not. */
export const rankedPlayers = (players: readonly PartyPlayer[]): PartyPlayer[] =>
  players.filter(({ played }) => played);
