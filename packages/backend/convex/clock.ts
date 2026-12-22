import { mutation } from "./_generated/server";
import { requirePlayer } from "./guest";
import { tokenValidator } from "./validators";

/**
 * Server time, so a client with a wrong clock can still show the right countdown.
 * A mutation, because the result of a query may be cached.
 */
export const now = mutation({
  args: { token: tokenValidator },
  handler: async (ctx, { token }): Promise<number> => {
    await requirePlayer(ctx, token);
    return Date.now();
  },
});
