import { describe, expect, test } from "vitest";
import { fitToAvailable, splitByMix } from "../src/questions/mix";
import { DEFAULT_MIX } from "../src/model/level";

describe("splitByMix", () => {
  test("largest remainder with 40/30/30", () => {
    expect(splitByMix(10, DEFAULT_MIX)).toEqual({ easy: 4, medium: 3, hard: 3 });
    expect(splitByMix(7, DEFAULT_MIX)).toEqual({ easy: 3, medium: 2, hard: 2 });
    expect(splitByMix(5, DEFAULT_MIX)).toEqual({ easy: 2, medium: 2, hard: 1 });
    expect(splitByMix(0, DEFAULT_MIX)).toEqual({ easy: 0, medium: 0, hard: 0 });
  });

  test("ties go to easy, then medium, then hard", () => {
    expect(splitByMix(1, { easy: 1, medium: 1, hard: 1 })).toEqual({ easy: 1, medium: 0, hard: 0 });
    expect(splitByMix(2, { easy: 1, medium: 1, hard: 1 })).toEqual({ easy: 1, medium: 1, hard: 0 });
  });

  test("custom mix and invalid input", () => {
    expect(splitByMix(10, { easy: 0, medium: 0, hard: 1 })).toEqual({
      easy: 0,
      medium: 0,
      hard: 10,
    });
    expect(() => splitByMix(-1, DEFAULT_MIX)).toThrow(RangeError);
    expect(() => splitByMix(1.5, DEFAULT_MIX)).toThrow(RangeError);
    expect(() => splitByMix(3, { easy: 0, medium: 0, hard: 0 })).toThrow(RangeError);
  });
});

describe("fitToAvailable", () => {
  test("keeps the mix when there are enough items", () => {
    const wanted = { easy: 4, medium: 3, hard: 3 };
    expect(fitToAvailable(wanted, { easy: 9, medium: 9, hard: 9 })).toEqual(wanted);
  });

  test("moves a shortfall to the nearest level", () => {
    const wanted = { easy: 4, medium: 3, hard: 3 };
    expect(fitToAvailable(wanted, { easy: 9, medium: 9, hard: 1 })).toEqual({
      easy: 4,
      medium: 5,
      hard: 1,
    });
    expect(fitToAvailable(wanted, { easy: 2, medium: 9, hard: 9 })).toEqual({
      easy: 2,
      medium: 5,
      hard: 3,
    });
    expect(fitToAvailable(wanted, { easy: 9, medium: 3, hard: 0 })).toEqual({
      easy: 7,
      medium: 3,
      hard: 0,
    });
  });

  test("throws when there are fewer items than questions", () => {
    expect(() =>
      fitToAvailable({ easy: 4, medium: 3, hard: 3 }, { easy: 3, medium: 3, hard: 3 }),
    ).toThrow(RangeError);
  });
});
