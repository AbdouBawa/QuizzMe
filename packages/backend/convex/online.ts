// The live state the web app plays from: duels.view plus what a client cannot know after a
// reload. Same rule as in view.ts: solutions and foreign answers only for closed rounds.
import { PLAYERS_PER_DUEL, type Answer, type Level } from "@quizzme/quiz-core";
import type { Doc, Id } from "./_generated/dataModel";
import { query, type QueryCtx } from "./_generated/server";
import { findPlayer } from "./guest";
import { findDuel, isMember } from "./lobby";
import { duelQuestions } from "./registry";
import { rematchState, type RematchState } from "./rematch";
import { findRound } from "./rounds";
import { codeValidator, tokenValidator } from "./validators";
import { memberView, visitorView, type MemberView, type VisitorView } from "./view";

export interface FinalAnswer {
  readonly answer: Answer;
  readonly correct: boolean;
  readonly elapsedMs: number;
  readonly points: number;
}

/** A closed round as shown in the final result. */
export interface FinalRound {
  readonly index: number;
  readonly itemId: string;
  readonly level: Level;
  readonly me: FinalAnswer | null;
  readonly opponent: FinalAnswer | null;
  /** Only whether a hint was taken, never its content. */
  readonly hints: { readonly me: boolean; readonly opponent: boolean };
  /** Somebody gave up while the round was open: a missing answer is no mistake. */
  readonly cutOff: boolean;
}

export interface MemberState extends MemberView {
  /** The caller's own answer in the current round. It says nothing about right or wrong. */
  readonly myAnswer: Answer | null;
  /** Start of the next round while the solution of the current one is shown. */
  readonly nextStartsAt: number | null;
  /** All closed rounds, only when the duel is finished. */
  readonly results: readonly FinalRound[] | null;
  readonly forfeited: "me" | "opponent" | null;
  readonly isRematch: boolean;
  readonly rematch: RematchState;
}

function finalAnswer(row: Doc<"answers"> | undefined): FinalAnswer | null {
  if (row === undefined) return null;
  const { answer, correct, elapsedMs, points } = row;
  return { answer, correct, elapsedMs, points };
}

async function roundRows(ctx: QueryCtx, roundId: Id<"rounds">) {
  const answers = await ctx.db
    .query("answers")
    .withIndex("by_round_player", (q) => q.eq("roundId", roundId))
    .take(PLAYERS_PER_DUEL);
  const hints = await ctx.db
    .query("hints")
    .withIndex("by_round_player", (q) => q.eq("roundId", roundId))
    .take(PLAYERS_PER_DUEL);
  return { answers, hints };
}

async function finalRounds(
  ctx: QueryCtx,
  duel: Doc<"duels">,
  me: Id<"players">,
): Promise<FinalRound[]> {
  const { _id: duelId } = duel;
  const questions = duelQuestions(duel);
  const rounds = await ctx.db
    .query("rounds")
    .withIndex("by_duel_index", (q) => q.eq("duelId", duelId))
    .collect();
  const results: FinalRound[] = [];
  for (const { _id: roundId, index, itemId, status, cutOff = false } of rounds) {
    const question = questions[index];
    if (status !== "closed" || question === undefined) continue;
    const { answers, hints } = await roundRows(ctx, roundId);
    results.push({
      index,
      itemId,
      level: question.publicQuestion.level,
      me: finalAnswer(answers.find((row) => row.playerId === me)),
      opponent: finalAnswer(answers.find((row) => row.playerId !== me)),
      hints: {
        me: hints.some((row) => row.playerId === me),
        opponent: hints.some((row) => row.playerId !== me),
      },
      cutOff,
    });
  }
  return results;
}

function forfeitedBy(duel: Doc<"duels">, me: Id<"players">): MemberState["forfeited"] {
  if (duel.forfeitedBy === undefined) return null;
  return duel.forfeitedBy === me ? "me" : "opponent";
}

async function answerOf(
  ctx: QueryCtx,
  round: Doc<"rounds"> | null,
  me: Id<"players">,
): Promise<Answer | null> {
  if (round === null) return null;
  const { _id: roundId } = round;
  const row = await ctx.db
    .query("answers")
    .withIndex("by_round_player", (q) => q.eq("roundId", roundId).eq("playerId", me))
    .first();
  return row?.answer ?? null;
}

async function memberState(
  ctx: QueryCtx,
  duel: Doc<"duels">,
  me: Doc<"players">,
): Promise<MemberState> {
  const { _id: duelId, phase, roundIndex } = duel;
  const { _id: myId } = me;
  const view = await memberView(ctx, duel, me);
  const round = await findRound(ctx, duelId, roundIndex);
  const next = phase === "round-closed" ? await findRound(ctx, duelId, roundIndex + 1) : null;
  const forfeited = forfeitedBy(duel, myId);
  const forfeitOutcome = forfeited === "me" ? "lost" : "won";
  return {
    ...view,
    outcome: forfeited === null ? view.outcome : forfeitOutcome,
    myAnswer: await answerOf(ctx, round, myId),
    nextStartsAt: next?.startsAt ?? null,
    results: phase === "finished" ? await finalRounds(ctx, duel, myId) : null,
    forfeited,
    isRematch: duel.isRematch ?? false,
    rematch: await rematchState(ctx, duel, myId),
  };
}

/**
 * Live state of a duel: members see their duel, everyone else only a join preview. The preview
 * also works before the visitor has a name, so they know what they are joining.
 */
export const state = query({
  args: { token: tokenValidator, inviteCode: codeValidator },
  handler: async (ctx, { token, inviteCode }): Promise<MemberState | VisitorView | null> => {
    const player = await findPlayer(ctx, token);
    const duel = await findDuel(ctx, inviteCode);
    if (duel === null) return null;
    if (player === null) return await visitorView(ctx, duel);
    const { _id: playerId } = player;
    return isMember(duel, playerId)
      ? await memberState(ctx, duel, player)
      : await visitorView(ctx, duel);
  },
});
