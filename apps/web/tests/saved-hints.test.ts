// Requirement (user, 2026-12-22): who does not use a joker is rewarded.
import { expect, test } from "vitest";
import { savedHints } from "@/features/duel/local/saved-hints";
import type { RoundResult } from "@/features/duel/types";

const round = (index: number, me: boolean, opponent: boolean): RoundResult => ({
  index,
  itemId: "NO",
  level: "easy",
  me: null,
  opponent: null,
  hints: { me, opponent },
});

test("every saved joker is worth 100 points, for the player and the bot", () => {
  const rounds = [round(0, false, true), round(1, false, true), round(2, true, false)];
  expect(savedHints(rounds)).toEqual({ me: 100, opponent: 0 });
  expect(savedHints(rounds.slice(0, 1))).toEqual({ me: 200, opponent: 100 });
});
