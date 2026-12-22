import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { partyTables } from "./party/schema";
import {
  answerValidator,
  choiceValidator,
  configValidator,
  difficultyValidator,
  hintValidator,
  phaseValidator,
  quizIdValidator,
  roundStatusValidator,
  settingsValidator,
} from "./validators";

export default defineSchema({
  /** A guest, identified by the SHA-256 hash of a secret token kept in the browser (ADR-0014). */
  players: defineTable({
    tokenHash: v.string(),
    name: v.string(),
  }).index("by_token_hash", ["tokenHash"]),
  /** Questions are rebuilt from `seed` on every call; only the solution id per round is stored. */
  duels: defineTable({
    inviteCode: v.string(),
    quizId: quizIdValidator,
    hostId: v.id("players"),
    guestId: v.union(v.id("players"), v.null()),
    phase: phaseValidator,
    seed: v.number(),
    config: configValidator,
    difficulty: difficultyValidator,
    settings: settingsValidator,
    /** Index of the round the players currently see (advances when a round opens). */
    roundIndex: v.number(),
    /** Set when a player gave up; decides the outcome regardless of points. */
    forfeitedBy: v.optional(v.id("players")),
    /** Rematch: who made the standing proposal, what they want, the new duel once both agreed. */
    rematchBy: v.optional(v.id("players")),
    rematchChoice: v.optional(choiceValidator),
    rematchId: v.optional(v.id("duels")),
    /** This duel is a rematch: both players are in from the start. */
    isRematch: v.optional(v.boolean()),
  }).index("by_invite_code", ["inviteCode"]),
  rounds: defineTable({
    duelId: v.id("duels"),
    index: v.number(),
    /** Solution id, server only. Also guards against question drift between deploys. */
    itemId: v.string(),
    status: roundStatusValidator,
    startsAt: v.number(),
    deadline: v.number(),
    /** Set when somebody gave up while the round was open, so not everyone could answer. */
    cutOff: v.optional(v.boolean()),
  }).index("by_duel_index", ["duelId", "index"]),
  /** At most one per round and player, chosen on the first request. */
  hints: defineTable({
    duelId: v.id("duels"),
    roundId: v.id("rounds"),
    playerId: v.id("players"),
    hint: hintValidator,
  })
    .index("by_round_player", ["roundId", "playerId"])
    .index("by_duel_player", ["duelId", "playerId"]),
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
  ...partyTables,
});
