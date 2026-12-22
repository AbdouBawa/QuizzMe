// Requirements (docs/research/lobby-plan.md): equal points share a place (1, 1, 3); two missed
// questions in a row count as away; a round waits for the active players only.
import { describe, expect, test } from "vitest";
import { expectedPlayers, isAway, placements } from "../src/index";

const player = (
  name: string,
  changes: { present?: boolean; firstRound?: number; missed?: number },
) => ({
  name,
  present: true,
  firstRound: 0,
  missed: 0,
  ...changes,
});
const names = (players: readonly { name: string }[]) => players.map(({ name }) => name);

describe("placements", () => {
  test.each([
    [
      [900, 900, 500],
      [1, 1, 3],
    ],
    [
      [100, 300, 200],
      [3, 1, 2],
    ],
    [
      [0, 0, 0],
      [1, 1, 1],
    ],
    [
      [5, 4, 4, 4, 1],
      [1, 2, 2, 2, 5],
    ],
    [[], []],
  ])("%j -> %j", (scores, places) => {
    expect(placements(scores)).toEqual(places);
  });
});

describe("who a round waits for", () => {
  test("two missed questions in a row mean away, one does not", () => {
    expect(isAway({ missed: 1 })).toBe(false);
    expect(isAway({ missed: 2 })).toBe(true);
  });

  test("not for players who left, are away or start later", () => {
    const players = [
      player("here", {}),
      player("left", { present: false }),
      player("away", { missed: 2 }),
      player("later", { firstRound: 4 }),
    ];
    expect(names(expectedPlayers(players, 3))).toEqual(["here"]);
    expect(names(expectedPlayers(players, 4))).toEqual(["here", "later"]);
  });

  test("for everybody when all are away, so the first answer cuts nobody off", () => {
    const players = [player("a", { missed: 2 }), player("b", { missed: 5 })];
    expect(names(expectedPlayers(players, 3))).toEqual(["a", "b"]);
  });

  test("for nobody when only latecomers are left", () => {
    expect(expectedPlayers([player("later", { firstRound: 4 })], 3)).toEqual([]);
  });
});
