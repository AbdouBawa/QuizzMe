import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

// Placeholder schema until T7 (duels, rounds, answers, players, progress).
export default defineSchema({
  examples: defineTable({
    text: v.string(),
  }),
});
