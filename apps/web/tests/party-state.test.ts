// Requirements: what a player sees of a round, and how the players of a party are named and shown.
import { describe, expect, test } from "vitest";
import {
  namesOf,
  rankedPlayers,
  roundViewOf,
  stripPlayers,
} from "@/features/duel/party/party-state";
import { ME, PARTY_OPEN, player } from "./fake-party-client";

const FR = { kind: "choice", itemId: "FR" } as const;
const CLOSED = { ...PARTY_OPEN, status: "closed", solutionItemId: "FR" } as const;
const seats = (players: readonly { seat: number }[]) => players.map(({ seat }) => seat);

describe("the own round", () => {
  test("an open round shows the pick at once, but never whether it is right", () => {
    const view = roundViewOf(ME, PARTY_OPEN, { roundIndex: 0, answer: FR });
    expect(view.own).toEqual({ kind: "locked", answer: FR });
    expect(view.locked).toBe(true);
  });

  test("a pick of the last round does not lock the next one", () => {
    const view = roundViewOf(ME, { ...PARTY_OPEN, index: 1 }, { roundIndex: 0, answer: FR });
    expect(view.answer).toBeNull();
    expect(view.locked).toBe(false);
  });

  test("answer and hint of the last round do not leak into the next one", () => {
    const me = {
      ...ME,
      round: { index: 0, answer: FR, hint: { kind: "letter", letter: "F" }, result: null },
    } as const;
    const view = roundViewOf(me, { ...PARTY_OPEN, index: 1 }, null);
    expect(view.answer).toBeNull();
    expect(view.hint).toBeNull();
  });

  test("a closed round is judged", () => {
    const result = { correct: true, points: 800 };
    const me = { ...ME, round: { index: 0, answer: FR, hint: null, result } };
    expect(roundViewOf(me, CLOSED, null).own).toMatchObject({
      kind: "judged",
      result,
      solutionId: "FR",
    });
  });

  test("a pick that never reached the server counts as no answer", () => {
    expect(roundViewOf(ME, CLOSED, { roundIndex: 0, answer: FR }).answer).toBeNull();
  });

  test("whoever joined during the question only watches", () => {
    const late = { ...ME, firstRound: 1 };
    expect(roundViewOf(late, PARTY_OPEN, null)).toMatchObject({ watching: true, locked: true });
    expect(roundViewOf(late, { ...PARTY_OPEN, index: 1 }, null).watching).toBe(false);
  });
});

describe("the players", () => {
  test("equal names get a number in the order they came, whatever the ranking", () => {
    const names = namesOf([player(3, "Ali"), player(1, "Ben"), player(0, "Ali")]);
    expect([names.get(0), names.get(1), names.get(3)]).toEqual(["Ali", "Ben", "Ali (2)"]);
  });

  test("the strip has the four best, or the three best and the own place", () => {
    const players = [4, 2, 0, 5, 1, 3].map((seat) => player(seat, `P${String(seat)}`));
    expect(seats(stripPlayers(players, 2))).toEqual([4, 2, 0, 5]);
    expect(seats(stripPlayers(players, 3))).toEqual([4, 2, 0, 3]);
    expect(seats(stripPlayers(players.slice(0, 2), 2))).toEqual([4, 2]);
  });

  test("whoever came after the last question is not in the ranking", () => {
    expect(seats(rankedPlayers([player(0, "Ada", { played: true }), player(1, "Ben")]))).toEqual([
      0,
    ]);
  });
});
