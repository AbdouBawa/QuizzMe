import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import {
  answerValidator,
  configValidator,
  difficultyValidator,
  phaseValidator,
  roundStatusValidator,
  settingsValidator,
} from "./validators";

export default defineSchema({
  examples: defineTable({
    text: v.string(),
  }),
  /** A guest, identified by the SHA-256 hash of a secret token kept in the browser (ADR-0014). */
  players: defineTable({
    tokenHash: v.string(),
    name: v.string(),
  }).index("by_token_hash", ["tokenHash"]),
  /** Questions are rebuilt from `seed` on every call; only the solution id per round is stored. */
  duels: defineTable({
    inviteCode: v.string(),
    quizId: v.literal("flags"),
    hostId: v.id("players"),
    guestId: v.union(v.id("players"), v.null()),
    phase: phaseValidator,
    seed: v.number(),
    config: configValidator,
    difficulty: difficultyValidator,
    settings: settingsValidator,
    /** Index of the round the players currently see (advances when a round opens). */
    roundIndex: v.number(),
  }).index("by_invite_code", ["inviteCode"]),
  rounds: defineTable({
    duelId: v.id("duels"),
    index: v.number(),
    /** Solution id, server only. Also guards against question drift between deploys. */
    itemId: v.string(),
    status: roundStatusValidator,
    startsAt: v.number(),
    deadline: v.number(),
  }).index("by_duel_index", ["duelId", "index"]),
  answers: defineTable({
    duelId: v.id("duels"),
    roundId: v.id("rounds"),
    playerId: v.id("players"),
    answer: answerValidator,
    correct: v.boolean(),
    points: v.number(),
    elapsedMs: v.number(),
  })
    .index("by_round_player", ["roundId", "playerId"])
    .index("by_duel", ["duelId"]),
});
