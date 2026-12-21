import { v } from "convex/values";
import { mutation } from "./_generated/server";
import { findPlayer, hashToken } from "./guest";
import { parseName, tokenValidator } from "./validators";

/** Creates the guest for this token or renames it. Returns only the display name. */
export const ensure = mutation({
  args: { token: tokenValidator, name: v.string() },
  handler: async (ctx, { token, name }): Promise<{ name: string }> => {
    const cleanName = parseName(name);
    const existing = await findPlayer(ctx, token);
    if (existing === null) {
      await ctx.db.insert("players", { tokenHash: await hashToken(token), name: cleanName });
    } else if (existing.name !== cleanName) {
      const { _id: playerId } = existing;
      await ctx.db.patch("players", playerId, { name: cleanName });
    }
    return { name: cleanName };
  },
});
