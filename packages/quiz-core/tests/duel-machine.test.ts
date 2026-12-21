import { describe, expect, test } from "vitest";
import {
  DEFAULT_DUEL_CONFIG,
  afterClose,
  duelConfig,
  evaluateSubmission,
  scheduleRound,
  shouldCloseEarly,
  totals,
  winner,
} from "../src/duel/duel-machine";
import { createFixedClock } from "../src/ports/clock";

const config = DEFAULT_DUEL_CONFIG;

describe("duelConfig", () => {
  test("defaults to 10 questions of 15 s and accepts only allowlisted values", () => {
    expect(duelConfig({})).toEqual(DEFAULT_DUEL_CONFIG);
    expect(duelConfig({ roundCount: 5, roundMs: 20_000 })).toMatchObject({
      roundCount: 5,
      roundMs: 20_000,
    });
    expect(() => duelConfig({ roundCount: 7 })).toThrow(RangeError);
    expect(() => duelConfig({ roundMs: 1 })).toThrow(RangeError);
  });
});

describe("scheduleRound", () => {
  test("first round starts after the countdown, later ones after the reveal", () => {
    const clock = createFixedClock(1_000);
    expect(scheduleRound(config, clock.now(), "first")).toEqual({
      startsAt: 4_000,
      deadline: 19_000,
    });
    clock.advance(20_000);
    expect(scheduleRound({ ...config, revealMs: 500 }, clock.now(), "next")).toEqual({
      startsAt: 21_500,
      deadline: 36_500,
    });
  });
});

describe("evaluateSubmission", () => {
  const timing = scheduleRound(config, 0, "first");
  const open = { status: "open" as const, ...timing };
  const clock = createFixedClock(timing.startsAt);
  const at = (now: number) => evaluateSubmission({ round: open, alreadyAnswered: false, now });

  test("accepts an answer in the open window and measures from the start", () => {
    clock.advance(2_500);
    expect(evaluateSubmission({ round: open, alreadyAnswered: false, now: clock.now() })).toEqual({
      ok: true,
      elapsedMs: 2_500,
    });
  });

  test("the deadline itself still counts, one millisecond later is late", () => {
    expect(at(timing.deadline)).toEqual({ ok: true, elapsedMs: config.roundMs });
    expect(at(timing.deadline + 1)).toEqual({ ok: false, reason: "late" });
  });

  test("rejects pending rounds, early answers, closed rounds and duplicates", () => {
    const now = timing.startsAt + 1;
    const pending = { ...open, status: "pending" as const };
    const closed = { ...open, status: "closed" as const };
    expect(evaluateSubmission({ round: pending, alreadyAnswered: false, now })).toEqual({
      ok: false,
      reason: "not-open",
    });
    expect(
      evaluateSubmission({ round: open, alreadyAnswered: false, now: timing.startsAt - 1 }),
    ).toEqual({ ok: false, reason: "not-open" });
    expect(evaluateSubmission({ round: closed, alreadyAnswered: false, now })).toEqual({
      ok: false,
      reason: "late",
    });
    expect(evaluateSubmission({ round: open, alreadyAnswered: true, now })).toEqual({
      ok: false,
      reason: "duplicate",
    });
  });
});

describe("round flow", () => {
  test("closes early only when both players answered", () => {
    expect(shouldCloseEarly(0)).toBe(false);
    expect(shouldCloseEarly(1)).toBe(false);
    expect(shouldCloseEarly(2)).toBe(true);
  });

  test("afterClose moves to the next round and finishes after the last", () => {
    expect(afterClose(0, config)).toEqual({ kind: "next", index: 1 });
    expect(afterClose(8, config)).toEqual({ kind: "next", index: 9 });
    expect(afterClose(9, config)).toEqual({ kind: "finish" });
  });
});

describe("totals and winner", () => {
  test("only answers of closed rounds count", () => {
    const result = totals([
      { playerId: "a", points: 900, roundClosed: true },
      { playerId: "b", points: 600, roundClosed: true },
      { playerId: "a", points: 0, roundClosed: true },
      { playerId: "b", points: 1000, roundClosed: false },
    ]);
    expect(result).toEqual({ a: 900, b: 600 });
  });

  test("winner has more points, equal points are a draw", () => {
    expect(winner({ playerId: "a", score: 900 }, { playerId: "b", score: 600 })).toBe("a");
    expect(winner({ playerId: "a", score: 100 }, { playerId: "b", score: 600 })).toBe("b");
    expect(winner({ playerId: "a", score: 600 }, { playerId: "b", score: 600 })).toBe("draw");
  });
});
