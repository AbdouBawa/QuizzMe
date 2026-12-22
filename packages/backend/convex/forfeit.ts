// Giving up a running duel. It ends at once and counts as lost for the player who gave up.
import { ConvexError } from "convex/values";
import { mutation } from "./_generated/server";
import { requirePlayer } from "./guest";
import { isMember, requireDuel } from "./lobby";
import { codeValidator, tokenValidator } from "./validators";

export const giveUp = mutation({
  args: { token: tokenValidator, inviteCode: codeValidator },
  handler: async (ctx, { token, inviteCode }): Promise<null> => {
    const { _id: playerId } = await requirePlayer(ctx, token);
    const duel = await requireDuel(ctx, inviteCode);
    if (!isMember(duel, playerId)) throw new ConvexError("not-a-member");
    if (duel.phase === "lobby") throw new ConvexError("not-started");
    // Already over (also: the opponent gave up a moment earlier): nothing changes.
    if (duel.phase === "finished") return null;
    const { _id: duelId } = duel;
    const rounds = await ctx.db
      .query("rounds")
      .withIndex("by_duel_index", (q) => q.eq("duelId", duelId))
      .collect();
    // The timers of these rounds stay scheduled. They ignore closed and missing rounds, so they
    // cannot bring the duel back; late answers and hint requests are rejected.
    for (const { _id: roundId, status } of rounds) {
      if (status === "open") {
        await ctx.db.patch("rounds", roundId, { status: "closed", cutOff: true });
      }
      if (status === "pending") await ctx.db.delete("rounds", roundId);
    }
    await ctx.db.patch("duels", duelId, { phase: "finished", forfeitedBy: playerId });
    return null;
  },
});
