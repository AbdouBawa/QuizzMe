// Rematch (ADR-0020, ADR-0021): one player proposes a quiz and a difficulty, the other one wants
// the same or proposes something else. Once both agree, a new duel with the same two players waits
// in its lobby, and whoever made the accepted proposal is its host and starts it.
import type { DuelPhase } from "@quizzme/quiz-core";
import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { mutation, type QueryCtx } from "./_generated/server";
import { requirePlayer } from "./guest";
import { insertDuel, isMember, requireDuel, startDuel } from "./lobby";
import { choiceValidator, codeValidator, tokenValidator, type DuelChoice } from "./validators";

/** Later than this the opponent has probably left the lobby, so nothing starts by itself. */
const AUTO_START_MS = 60_000;

/** What the players of a finished duel see about its rematch. */
export interface RematchState {
  /** Whose proposal stands. */
  readonly askedBy: "me" | "opponent" | null;
  /** The proposal; until there is one, the settings of the finished duel. */
  readonly settings: DuelChoice;
  /** The new duel, once both agreed. */
  readonly next: { readonly inviteCode: string; readonly phase: DuelPhase } | null;
}

function proposal({ rematchChoice, quizId, difficulty }: Doc<"duels">): DuelChoice {
  return rematchChoice ?? { quizId, difficulty };
}

export async function rematchState(
  ctx: QueryCtx,
  duel: Doc<"duels">,
  me: Id<"players">,
): Promise<RematchState> {
  const { rematchBy, rematchId } = duel;
  const asker = rematchBy === me ? "me" : "opponent";
  const next = rematchId === undefined ? null : await ctx.db.get("duels", rematchId);
  return {
    askedBy: rematchBy === undefined ? null : asker,
    settings: proposal(duel),
    next: next === null ? null : { inviteCode: next.inviteCode, phase: next.phase },
  };
}

/**
 * Says what the caller wants to play next (default: the same again). If the opponent's proposal is
 * the same, both agreed. Otherwise it replaces the standing proposal, so nobody accepts something
 * they have not seen. The code is null until both agreed.
 */
export const ask = mutation({
  args: {
    token: tokenValidator,
    inviteCode: codeValidator,
    settings: v.optional(choiceValidator),
  },
  handler: async (ctx, { token, inviteCode, settings }): Promise<{ inviteCode: string | null }> => {
    const { _id: playerId } = await requirePlayer(ctx, token);
    const duel = await requireDuel(ctx, inviteCode);
    if (!isMember(duel, playerId)) throw new ConvexError("not-a-member");
    if (duel.phase !== "finished") throw new ConvexError("not-finished");
    const { _id: duelId, rematchBy, rematchId, quizId, difficulty } = duel;
    if (rematchId !== undefined) {
      const existing = await ctx.db.get("duels", rematchId);
      return { inviteCode: existing?.inviteCode ?? null };
    }
    const wanted = settings ?? { quizId, difficulty };
    const offered = proposal(duel);
    const same = wanted.quizId === offered.quizId && wanted.difficulty === offered.difficulty;
    if (rematchBy === undefined || rematchBy === playerId || !same) {
      await ctx.db.patch("duels", duelId, { rematchBy: playerId, rematchChoice: wanted });
      return { inviteCode: null };
    }
    const next = await insertDuel(ctx, {
      hostId: rematchBy,
      guestId: playerId,
      ...offered,
      isRematch: true,
    });
    await ctx.db.patch("duels", duelId, { rematchId: next.duelId });
    return { inviteCode: next.inviteCode };
  },
});

/**
 * Called by the page of whoever asked, on the new duel. Starts it only right after the agreement;
 * later the host decides in the lobby, because the opponent may be gone.
 */
export const begin = mutation({
  args: { token: tokenValidator, inviteCode: codeValidator },
  handler: async (ctx, { token, inviteCode }): Promise<null> => {
    const { _id: playerId } = await requirePlayer(ctx, token);
    const duel = await requireDuel(ctx, inviteCode);
    const { _creationTime: agreedAt } = duel;
    const fresh = Date.now() - agreedAt <= AUTO_START_MS;
    if (duel.isRematch === true && fresh) await startDuel(ctx, duel, playerId);
    return null;
  },
});
