// Round lifecycle: create a pending round, open it at its start, close it at its deadline
// (or early, when both answered). Scheduled calls are idempotent: a stale timer is a no-op.
import { afterClose, scheduleRound } from "@quizzme/quiz-core";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { internalMutation, type MutationCtx, type QueryCtx } from "./_generated/server";
import { duelQuestion } from "./registry";

/** Inserts round `index` as pending and schedules its opening and closing. */
export async function createRound(
  ctx: MutationCtx,
  duel: Doc<"duels">,
  index: number,
  kind: "first" | "next",
): Promise<void> {
  const { _id: duelId, config } = duel;
  const { startsAt, deadline } = scheduleRound(config, Date.now(), kind);
  const { itemId } = duelQuestion(duel, index);
  const roundId = await ctx.db.insert("rounds", {
    duelId,
    index,
    itemId,
    status: "pending",
    startsAt,
    deadline,
  });
  await ctx.scheduler.runAt(startsAt, internal.rounds.open, { roundId });
  await ctx.scheduler.runAt(deadline, internal.rounds.close, { roundId });
}

/** Closes a round once and moves the duel on: next round (after the reveal) or finished. */
export async function closeRound(ctx: MutationCtx, round: Doc<"rounds">): Promise<void> {
  if (round.status === "closed") return;
  const { _id: roundId, duelId, index } = round;
  await ctx.db.patch("rounds", roundId, { status: "closed" });
  const duel = await ctx.db.get("duels", duelId);
  if (duel === null) return;
  const next = afterClose(index, duel.config);
  if (next.kind === "finish") {
    await ctx.db.patch("duels", duelId, { phase: "finished" });
    return;
  }
  await ctx.db.patch("duels", duelId, { phase: "round-closed" });
  await createRound(ctx, duel, next.index, "next");
}

export const open = internalMutation({
  args: { roundId: v.id("rounds") },
  handler: async (ctx, { roundId }): Promise<null> => {
    const round = await ctx.db.get("rounds", roundId);
    if (round?.status !== "pending") return null;
    await ctx.db.patch("rounds", roundId, { status: "open" });
    // The view follows roundIndex, so it moves on only when the next question is visible.
    await ctx.db.patch("duels", round.duelId, { phase: "round-open", roundIndex: round.index });
    return null;
  },
});

export const close = internalMutation({
  args: { roundId: v.id("rounds") },
  handler: async (ctx, { roundId }): Promise<null> => {
    const round = await ctx.db.get("rounds", roundId);
    if (round !== null) await closeRound(ctx, round);
    return null;
  },
});

/** Round `index` of a duel, or null. */
export async function findRound(
  ctx: QueryCtx,
  duelId: Id<"duels">,
  index: number,
): Promise<Doc<"rounds"> | null> {
  return await ctx.db
    .query("rounds")
    .withIndex("by_duel_index", (q) => q.eq("duelId", duelId).eq("index", index))
    .unique();
}
