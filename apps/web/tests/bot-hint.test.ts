import { describe, expect, test } from "vitest";
import { initLocalDuel } from "@/features/duel/local/local-duel-reducer";
import { getQuizEntry } from "@/quiz/registry";

const duel = () =>
  initLocalDuel({
    definition: getQuizEntry("flags").definition,
    settings: { quizId: "flags", difficulty: "medium" },
    locale: "de",
    seed: 42,
    now: 0,
  });

describe("the bot's hint draws leave the duel of a seed unchanged", () => {
  // Picks recorded before the bot could take hints; times since the bot became faster.
  test("same questions and bot answers as before", () => {
    const { questions, botPlans } = duel();
    expect(questions.map((question) => question.itemId).join(" ")).toMatchInlineSnapshot(
      `"NA SE MK LY GD CI ZW AT VN GB"`,
    );
    expect(
      botPlans.map((plan) => `${plan.itemId} ${String(plan.elapsedMs)}`).join(", "),
    ).toMatchInlineSnapshot(
      `"NA 3845, SE 5622, MK 5374, LY 4789, PT 4854, CI 3879, ZW 3322, DK 3655, AO 4069, FR 4265"`,
    );
  });
});
