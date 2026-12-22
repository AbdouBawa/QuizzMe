// Answers and hints in a party, with the same rules and points as in a duel.
import {
  HINTS_PER_DUEL,
  evaluateHintRequest,
  evaluateSubmission,
  isAway,
  scoreAnswer,
  type Hint,
  type SubmissionInput,
} from "@quizzme/quiz-core";
import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import { mutation, type MutationCtx } from "../_generated/server";
import { assertAnswerShape, newHint, roundQuestion } from "../play";
import { answerValidator, codeValidator, localeValidator, tokenValidator } from "../validators";
import { findRound, memberHints, requireMember, type Target } from "./data";
import { closeIfDone } from "./rounds";

const targetArgs = { token: tokenValidator, inviteCode: codeValidator };
/** Which question is meant. The game number keeps a late click out of the next game. */
const roundArgs = { ...targetArgs, game: v.number(), roundIndex: v.number() };

async function hasAnswered(
  ctx: MutationCtx,
  roundId: Id<"partyRounds">,
  memberId: Id<"partyMembers">,
): Promise<boolean> {
  const row = await ctx.db
    .query("partyAnswers")
    .withIndex("by_round_member", (q) => q.eq("roundId", roundId).eq("memberId", memberId))
    .first();
  return row !== null;
}

async function findHint(
  ctx: MutationCtx,
  roundId: Id<"partyRounds">,
  memberId: Id<"partyMembers">,
): Promise<Doc<"partyHints"> | null> {
  return await ctx.db
    .query("partyHints")
    .withIndex("by_round_member", (q) => q.eq("roundId", roundId).eq("memberId", memberId))
    .unique();
}

/** The caller, the round they mean, and what decides whether they may still act in it. */
async function requireRound(
  ctx: MutationCtx,
  input: Target & { game: number; roundIndex: number },
) {
  const { party, me } = await requireMember(ctx, input);
  if (party.game !== input.game) throw new ConvexError("late");
  const round = await findRound(ctx, party, input.roundIndex);
  if (round === null) throw new ConvexError("not-open");
  if (round.index < me.firstRound) throw new ConvexError("not-in-round");
  const { _id: roundId } = round;
  const { _id: memberId } = me;
  const submission: SubmissionInput = {
    round,
    alreadyAnswered: await hasAnswered(ctx, roundId, memberId),
    now: Date.now(),
  };
  return { party, me, round, submission };
}

export const submitAnswer = mutation({
  args: { ...roundArgs, answer: answerValidator },
  handler: async (ctx, { answer, ...input }): Promise<{ accepted: true }> => {
    const { party, me, round, submission } = await requireRound(ctx, input);
    const verdict = evaluateSubmission(submission);
    if (!verdict.ok) throw new ConvexError(verdict.reason);
    const question = roundQuestion(party, round);
    assertAnswerShape(question, answer);
    const { _id: roundId } = round;
    const { _id: memberId } = me;
    const correct = question.check(answer);
    const points = scoreAnswer({
      correct,
      elapsedMs: verdict.elapsedMs,
      limitMs: party.config.roundMs,
      hintUsed: (await findHint(ctx, roundId, memberId)) !== null,
    });
    // The points are booked when the round closes. Before that they would give the solution away.
    const { game } = party;
    await ctx.db.insert("partyAnswers", { game, roundId, memberId, answer, correct, points });
    await closeIfDone(ctx, party, round);
    return { accepted: true };
  },
});

/** The member's hint for the open round: created once, a repeated request returns the same. */
export const requestHint = mutation({
  args: { ...roundArgs, locale: localeValidator },
  handler: async (ctx, { locale, ...input }): Promise<Hint> => {
    const { party, me, round, submission } = await requireRound(ctx, input);
    const verdict = evaluateHintRequest(submission);
    if (!verdict.ok) throw new ConvexError(verdict.reason);
    const { _id: roundId } = round;
    const { _id: memberId } = me;
    const stored = await findHint(ctx, roundId, memberId);
    if (stored !== null) return stored.hint;
    const taken = await memberHints(ctx, memberId, party.game);
    if (taken.length >= HINTS_PER_DUEL) throw new ConvexError("no-hints-left");
    const hint = newHint(roundQuestion(party, round), locale);
    await ctx.db.insert("partyHints", { game: party.game, roundId, memberId, hint });
    return hint;
  },
});

/** "Still here": somebody who only did not know two answers in a row is waited for again. */
export const wake = mutation({
  args: targetArgs,
  handler: async (ctx, target): Promise<null> => {
    const { me } = await requireMember(ctx, target);
    const { _id: memberId } = me;
    if (isAway(me)) await ctx.db.patch("partyMembers", memberId, { missed: 0 });
    return null;
  },
});
