// Rematch (ADR-0020): both players have to want it. Then a new duel with the same two players
// waits in its lobby, and whoever asked first is its host and starts it.
import type { DuelPhase } from "@quizzme/quiz-core";
import { ConvexError } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { mutation, type QueryCtx } from "./_generated/server";
import { requirePlayer } from "./guest";
import { insertDuel, isMember, requireDuel, startDuel } from "./lobby";
import { codeValidator, tokenValidator } from "./validators";

/** Later than this the opponent has probably left the lobby, so nothing starts by itself. */
const AUTO_START_MS = 60_000;

/** What the players of a finished duel see about its rematch. */
export interface RematchState {
  readonly askedBy: "me" | "opponent" | null;
  /** The new duel, once both agreed. */
  readonly next: { readonly inviteCode: string; readonly phase: DuelPhase } | null;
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
    next: next === null ? null : { inviteCode: next.inviteCode, phase: next.phase },
  };
}

/** Asks for a rematch, or accepts the opponent's. The code is null until both agreed. */
export const ask = mutation({
  args: { token: tokenValidator, inviteCode: codeValidator },
  handler: async (ctx, { token, inviteCode }): Promise<{ inviteCode: string | null }> => {
    const { _id: playerId } = await requirePlayer(ctx, token);
    const duel = await requireDuel(ctx, inviteCode);
    if (!isMember(duel, playerId)) throw new ConvexError("not-a-member");
    if (duel.phase !== "finished") throw new ConvexError("not-finished");
    const { _id: duelId, rematchBy, rematchId, quizId, difficulty } = duel;
    if (rematchId !== undefined) {
      const existing = await ctx.db.get("duels", rematchId);
      return { inviteCode: existing?.inviteCode ?? null };
    }
    if (rematchBy === undefined) await ctx.db.patch("duels", duelId, { rematchBy: playerId });
    if (rematchBy === undefined || rematchBy === playerId) return { inviteCode: null };
    const next = await insertDuel(ctx, {
      hostId: rematchBy,
      guestId: playerId,
      quizId,
      difficulty,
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
