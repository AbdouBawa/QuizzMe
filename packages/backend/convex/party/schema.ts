// Tables of the party ("Lobby" in the app), next to the duel tables. A party is played again with
// the same code, so rounds, answers and hints carry the number of the game they belong to.
import { defineTable } from "convex/server";
import { v } from "convex/values";
import {
  answerValidator,
  configValidator,
  difficultyValidator,
  hintValidator,
  phaseValidator,
  quizIdValidator,
  roundStatusValidator,
  settingsValidator,
} from "../validators";
import { memberStatusValidator } from "./validators";

export const partyTables = {
  parties: defineTable({
    inviteCode: v.string(),
    /** Opens the shared live view. Only members get it; a new one after somebody was removed. */
    viewKey: v.string(),
    hostSeat: v.number(),
    /** Seats count up and are never given to somebody else. */
    nextSeat: v.number(),
    /** Counts the games of this party, starting with 1. */
    game: v.number(),
    phase: phaseValidator,
    quizId: quizIdValidator,
    difficulty: difficultyValidator,
    seed: v.number(),
    config: configValidator,
    settings: settingsValidator,
    /** Index of the round the players currently see (advances when a round opens). */
    roundIndex: v.number(),
    finishedAt: v.optional(v.number()),
  }).index("by_invite_code", ["inviteCode"]),
  /**
   * One row per guest and party. While a round is open, answers and hints do not touch it: every
   * change goes to all players and would tell them something.
   */
  partyMembers: defineTable({
    partyId: v.id("parties"),
    playerId: v.id("players"),
    /** How the player is called in every view, never by a database id. */
    seat: v.number(),
    name: v.string(),
    status: memberStatusValidator,
    /** Points of the closed rounds of this game, without `hintBonus`. */
    score: v.number(),
    lastPoints: v.number(),
    /** Missed rounds in a row. */
    missed: v.number(),
    /** First round of this game the player takes part in. */
    firstRound: v.number(),
    /** At least one round of this game counted for this player. */
    played: v.boolean(),
    hintBonus: v.number(),
  })
    .index("by_party_seat", ["partyId", "seat"])
    .index("by_party_player", ["partyId", "playerId"]),
  partyRounds: defineTable({
    partyId: v.id("parties"),
    game: v.number(),
    index: v.number(),
    /** Solution id, server only. */
    itemId: v.string(),
    status: roundStatusValidator,
    startsAt: v.number(),
    deadline: v.number(),
    /** Closed before the deadline: a missing answer is no mistake. */
    cutOff: v.optional(v.boolean()),
  }).index("by_party_game_index", ["partyId", "game", "index"]),
  partyAnswers: defineTable({
    game: v.number(),
    roundId: v.id("partyRounds"),
    memberId: v.id("partyMembers"),
    answer: answerValidator,
    correct: v.boolean(),
    points: v.number(),
  })
    .index("by_round_member", ["roundId", "memberId"])
    .index("by_member_game", ["memberId", "game"]),
  /** At most one per round and member. */
  partyHints: defineTable({
    game: v.number(),
    roundId: v.id("partyRounds"),
    memberId: v.id("partyMembers"),
    hint: hintValidator,
  })
    .index("by_round_member", ["roundId", "memberId"])
    .index("by_member_game", ["memberId", "game"]),
};
