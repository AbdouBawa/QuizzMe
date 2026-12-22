import { describe, expect, test } from "vitest";
import { initLocalDuel } from "@/features/duel/local/local-duel-reducer";
import { getQuizEntry } from "@/features/duel/registry";

const duel = () =>
  initLocalDuel({
    definition: getQuizEntry("flags").definition,
    settings: { quizId: "flags", difficulty: "medium" },
    locale: "de",
    seed: 42,
    now: 0,
  });

describe("the bot's hint draws leave the duel of a seed unchanged", () => {
  // Recorded before the bot could take hints.
  test("same questions and bot answers as before", () => {
    const { questions, botPlans } = duel();
    expect(questions.map((question) => question.itemId).join(" ")).toMatchInlineSnapshot(
      `"NA SE MK LY GD CI ZW AT VN GB"`,
    );
    expect(
      botPlans.map((plan) => `${plan.itemId} ${String(plan.elapsedMs)}`).join(", "),
    ).toMatchInlineSnapshot(
      `"NA 7877, SE 11827, MK 11276, LY 9976, PT 10120, CI 7954, ZW 6716, DK 7456, AO 8375, FR 8811"`,
    );
  });
});
