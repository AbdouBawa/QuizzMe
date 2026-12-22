// Public duel API. Every function first resolves the caller from the guest token
// (requirePlayer) and checks membership itself. Logic lives in lobby.ts, play.ts and view.ts.
import { DEFAULT_DUEL_DIFFICULTY, type Hint } from "@quizzme/quiz-core";
import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requirePlayer } from "./guest";
import { findDuel, insertDuel, isMember, joinDuel, requireDuel, startDuel } from "./lobby";
import { requestHint as hint, submitAnswer as submit } from "./play";
import { duelView, type MemberView, type VisitorView } from "./view";
import {
  answerValidator,
  codeValidator,
  difficultyValidator,
  localeValidator,
  quizIdValidator,
  tokenValidator,
} from "./validators";

export const create = mutation({
  args: {
    token: tokenValidator,
    quizId: quizIdValidator,
    difficulty: v.optional(difficultyValidator),
  },
  handler: async (ctx, { token, quizId, difficulty }): Promise<{ inviteCode: string }> => {
    const { _id: playerId } = await requirePlayer(ctx, token);
    const { inviteCode } = await insertDuel(ctx, {
      hostId: playerId,
      guestId: null,
      quizId,
      difficulty: difficulty ?? DEFAULT_DUEL_DIFFICULTY,
      isRematch: false,
    });
    return { inviteCode };
  },
});

export const join = mutation({
  args: { token: tokenValidator, inviteCode: codeValidator },
  handler: async (ctx, { token, inviteCode }): Promise<null> => {
    const { _id: playerId } = await requirePlayer(ctx, token);
    await joinDuel(ctx, await requireDuel(ctx, inviteCode), playerId);
    return null;
  },
});

export const start = mutation({
  args: { token: tokenValidator, inviteCode: codeValidator },
  handler: async (ctx, { token, inviteCode }): Promise<null> => {
    const { _id: playerId } = await requirePlayer(ctx, token);
    await startDuel(ctx, await requireDuel(ctx, inviteCode), playerId);
    return null;
  },
});

export const submitAnswer = mutation({
  args: {
    token: tokenValidator,
    inviteCode: codeValidator,
    roundIndex: v.number(),
    answer: answerValidator,
  },
  handler: async (ctx, { token, inviteCode, roundIndex, answer }): Promise<{ accepted: true }> => {
    const { _id: playerId } = await requirePlayer(ctx, token);
    const duel = await requireDuel(ctx, inviteCode);
    if (!isMember(duel, playerId)) throw new ConvexError("not-a-member");
    await submit(ctx, duel, playerId, { roundIndex, answer });
    return { accepted: true };
  },
});

export const requestHint = mutation({
  args: {
    token: tokenValidator,
    inviteCode: codeValidator,
    roundIndex: v.number(),
    locale: localeValidator,
  },
  handler: async (ctx, { token, inviteCode, roundIndex, locale }): Promise<Hint> => {
    const { _id: playerId } = await requirePlayer(ctx, token);
    const duel = await requireDuel(ctx, inviteCode);
    if (!isMember(duel, playerId)) throw new ConvexError("not-a-member");
    return await hint(ctx, duel, playerId, { roundIndex, locale });
  },
});

/** Live view of a duel: members see their duel, everyone else only a join preview. */
export const view = query({
  args: { token: tokenValidator, inviteCode: codeValidator },
  handler: async (ctx, { token, inviteCode }): Promise<MemberView | VisitorView | null> => {
    const player = await requirePlayer(ctx, token);
    const duel = await findDuel(ctx, inviteCode);
    return duel === null ? null : await duelView(ctx, duel, player);
  },
});
