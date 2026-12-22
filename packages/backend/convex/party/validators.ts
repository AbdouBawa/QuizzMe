import { v } from "convex/values";

/** in: a player now; left: gone, but still in the standings; removed: may not come back. */
export const memberStatusValidator = v.union(
  v.literal("in"),
  v.literal("left"),
  v.literal("removed"),
);
