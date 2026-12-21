import { flagsQuiz } from "@quizzme/quiz-flags";
import { flagsView } from "@quizzme/quiz-flags/view";
import { describe, expect, test } from "vitest";
import { getQuizEntry, QUIZ_IDS, QUIZ_REGISTRY } from "@/features/duel/registry";

describe("quiz registry", () => {
  test("every id matches its quiz definition", () => {
    expect(QUIZ_IDS).toContain("flags");
    for (const id of QUIZ_IDS) expect(QUIZ_REGISTRY[id].definition.id).toBe(id);
    expect(flagsView.quizId).toBe(flagsQuiz.id);
  });

  test("item labels are localized", () => {
    const entry = getQuizEntry("flags");
    expect(entry.itemLabel("TD", "de")).toBe("Tschad");
    expect(entry.itemLabel("TD", "en")).toBe("Chad");
  });

  test("search shows the localized name even when an alias matched", () => {
    const entry = getQuizEntry("flags");
    expect(entry.search("Chad", "de", 5)[0]).toEqual({ id: "TD", label: "Tschad" });
    expect(entry.search("tsch", "de", 5).map((s) => s.label)).toContain("Tschad");
    const ids = entry.search("a", "de", 5).map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
