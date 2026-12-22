// Guest identity (ADR-0014): the browser keeps a secret token, the server stores only its hash.
// The token is never returned, logged or put into URLs.
import { ConvexError } from "convex/values";
import type { Doc } from "./_generated/dataModel";
import type { QueryCtx } from "./_generated/server";
import { assertToken } from "./validators";

/** SHA-256 of the token as lower-case hex. */
export async function hashToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function findPlayer(ctx: QueryCtx, token: string): Promise<Doc<"players"> | null> {
  assertToken(token);
  const tokenHash = await hashToken(token);
  return await ctx.db
    .query("players")
    .withIndex("by_token_hash", (q) => q.eq("tokenHash", tokenHash))
    .unique();
}

/** The calling player. Every public duel function starts with this, except the join preview. */
export async function requirePlayer(ctx: QueryCtx, token: string): Promise<Doc<"players">> {
  const player = await findPlayer(ctx, token);
  if (player === null) throw new ConvexError("unknown-player");
  return player;
}
