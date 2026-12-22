import { createSeededRng, LEVELS, type Level, type Question } from "@quizzme/quiz-core";
import { describe, expect, test } from "vitest";
import { BOT_PROFILES, planBot } from "@/features/duel/local/bot";

const question = (options: string[] | null): Question => ({
  index: 0,
  itemId: "TD",
  level: "medium",
  mode: options ? { kind: "choice", optionCount: options.length } : { kind: "type" },
  prompt: null,
  options,
});

const LIMIT = 10_000;
const RUNS = 2000;

function stats(difficulty: Level) {
  const rng = createSeededRng(`bot-${difficulty}`);
  let correct = 0;
  let time = 0;
  for (let i = 0; i < RUNS; i++) {
    const plan = planBot(rng, question(null), ["TD", "RO", "MD"], LIMIT, difficulty);
    if (plan.correct) correct++;
    time += plan.elapsedMs;
  }
  return { accuracy: correct / RUNS, avgMs: time / RUNS };
}

describe("planBot", () => {
  test.each(LEVELS)("answers inside the time window for %s", (difficulty) => {
    const rng = createSeededRng(1);
    const { minShare, maxShare } = BOT_PROFILES[difficulty];
    for (let i = 0; i < 200; i++) {
      const plan = planBot(rng, question(["TD", "RO", "MD", "AD"]), [], LIMIT, difficulty);
      expect(plan.elapsedMs).toBeGreaterThanOrEqual(LIMIT * minShare);
      expect(plan.elapsedMs).toBeLessThanOrEqual(LIMIT * maxShare);
    }
  });

  test.each(LEVELS)("nobody waits long for it on %s", (difficulty) => {
    expect(BOT_PROFILES[difficulty].maxShare).toBeLessThan(0.5);
  });

  test("wrong picks come from the options, correct picks are the solution", () => {
    const rng = createSeededRng(2);
    for (let i = 0; i < 200; i++) {
      const plan = planBot(rng, question(["TD", "RO", "MD"]), [], LIMIT, "easy");
      expect(["TD", "RO", "MD"]).toContain(plan.itemId);
      expect(plan.correct).toBe(plan.itemId === "TD");
    }
  });

  test("gets more accurate and faster with the difficulty", () => {
    const [easy, medium, hard] = LEVELS.map(stats);
    if (!easy || !medium || !hard) throw new Error("missing stats");
    expect(easy.accuracy).toBeCloseTo(BOT_PROFILES.easy.accuracy, 1);
    expect(hard.accuracy).toBeCloseTo(BOT_PROFILES.hard.accuracy, 1);
    expect(easy.accuracy).toBeLessThan(medium.accuracy);
    expect(medium.accuracy).toBeLessThan(hard.accuracy);
    expect(easy.avgMs).toBeGreaterThan(medium.avgMs);
    expect(medium.avgMs).toBeGreaterThan(hard.avgMs);
  });
});
