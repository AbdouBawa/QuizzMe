// Public duel API. Every function first resolves the caller from the guest token
// (requirePlayer) and checks membership itself. Logic lives in lobby.ts, play.ts and view.ts.
import { DEFAULT_DUEL_DIFFICULTY } from "@quizzme/quiz-core";
import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requirePlayer } from "./guest";
import { createDuel, findDuel, isMember, joinDuel, requireDuel, startDuel } from "./lobby";
import { submitAnswer as submit } from "./play";
import { duelView, type MemberView, type VisitorView } from "./view";
import { answerValidator, codeValidator, difficultyValidator, tokenValidator } from "./validators";

export const create = mutation({
  args: {
    token: tokenValidator,
    quizId: v.literal("flags"),
    difficulty: v.optional(difficultyValidator),
    /** Optional, allowlisted (ROUND_COUNT_OPTIONS / ROUND_MS_OPTIONS); default 10 x 15 s. */
    roundCount: v.optional(v.number()),
    roundMs: v.optional(v.number()),
  },
  handler: async (ctx, { token, difficulty, ...rest }): Promise<{ inviteCode: string }> => {
    const { _id: playerId } = await requirePlayer(ctx, token);
    return await createDuel(ctx, playerId, {
      ...rest,
      difficulty: difficulty ?? DEFAULT_DUEL_DIFFICULTY,
    });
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

/** Live view of a duel: members see their duel, everyone else only a join preview. */
export const view = query({
  args: { token: tokenValidator, inviteCode: codeValidator },
  handler: async (ctx, { token, inviteCode }): Promise<MemberView | VisitorView | null> => {
    const player = await requirePlayer(ctx, token);
    const duel = await findDuel(ctx, inviteCode);
    return duel === null ? null : await duelView(ctx, duel, player);
  },
});
