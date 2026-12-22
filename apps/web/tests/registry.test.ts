import { DUEL_CONFIG, DUEL_PRESETS, createSeededRng } from "@quizzme/quiz-core";
import { flagsQuiz } from "@quizzme/quiz-flags";
import { flagsView } from "@quizzme/quiz-flags/view";
import { describe, expect, test } from "vitest";
import { resolveTypedAnswer } from "@/quiz/resolve-typed-answer";
import { getQuizEntry, QUIZ_IDS, QUIZ_REGISTRY } from "@/quiz/registry";
import ar from "../messages/ar.json";
import de from "../messages/de.json";
import en from "../messages/en.json";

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

describe("three quizzes are playable (T6 + user decision)", () => {
  test("all four quizzes are in the registry", () => {
    expect(QUIZ_IDS.toSorted()).toEqual(["capitals", "cities", "flags", "map"]);
  });

  test("every quiz has a tile preview and a question text, label and typing label in de and en", () => {
    for (const id of QUIZ_IDS) {
      const entry = QUIZ_REGISTRY[id];
      expect(entry.Preview).not.toBeNull();
      for (const messages of [de, en]) {
        const texts: Record<string, string> = messages[entry.messages];
        for (const key of ["question", "typeLabel", "promptLabel"]) {
          expect(texts[key], `${entry.messages}.${key}`).toBeTruthy();
        }
        expect(messages.Quizzes[id]).toBeTruthy();
      }
    }
  });

  test("the zoom buttons of the city map are labelled in every language", () => {
    for (const { QuizCities } of [de, en, ar]) {
      expect(QuizCities.zoomIn).toBeTruthy();
      expect(QuizCities.zoomOut).toBeTruthy();
    }
  });

  test("capitals: answers and suggestions are capital names, in the current language", () => {
    const entry = getQuizEntry("capitals");
    expect(entry.itemLabel("DK", "de")).toBe("Kopenhagen");
    expect(entry.itemLabel("DK", "en")).toBe("Copenhagen");
    expect(entry.search("kopenh", "de", 5)[0]).toEqual({ id: "DK", label: "Kopenhagen" });
    expect(entry.search("Copenhagen", "de", 5)[0]).toEqual({ id: "DK", label: "Kopenhagen" });
  });

  test("capitals: the prompt label is the localized country name, others stay neutral", () => {
    const capitals = getQuizEntry("capitals");
    const question = {
      index: 0,
      mode: { kind: "type" },
      level: "easy",
      options: null,
      prompt: { kind: "capital", countryId: "DK" },
    } as const;
    expect(capitals.promptLabel(question, "de", "neutral")).toBe("Dänemark");
    expect(getQuizEntry("flags").promptLabel(question, "de", "neutral")).toBe("neutral");
  });

  test("capitals typing: Enter on a partial name submits the first suggestion, judged correct", () => {
    const entry = getQuizEntry("capitals");
    const typed = resolveTypedAnswer("kopenh", entry.search("kopenh", "de", 5));
    const question = {
      index: 0,
      itemId: "DK",
      level: "hard",
      mode: { kind: "type" },
      prompt: { kind: "capital", countryId: "DK" },
      options: null,
    } as const;
    expect(entry.definition.check(question, { kind: "text", text: typed }, "de")).toBe(true);
  });

  test("map: names are typed like for flags and every quiz builds 10 questions", () => {
    expect(
      getQuizEntry("map")
        .search("tsch", "de", 5)
        .map((s) => s.label),
    ).toContain("Tschad");
    for (const id of QUIZ_IDS) {
      const questions = QUIZ_REGISTRY[id].definition.buildQuestions(
        { count: DUEL_CONFIG.roundCount, ...DUEL_PRESETS.medium },
        createSeededRng(1),
      );
      expect(questions).toHaveLength(DUEL_CONFIG.roundCount);
    }
  });
});

describe("Israel (IL) is not in the pool (user decision)", () => {
  const DIFFICULTIES = ["easy", "medium", "hard"] as const;

  test("never asked and never offered as an option, in any quiz, difficulty or seed", () => {
    for (const id of QUIZ_IDS) {
      for (const difficulty of DIFFICULTIES) {
        for (let seed = 0; seed < 25; seed++) {
          const questions = QUIZ_REGISTRY[id].definition.buildQuestions(
            { count: 40, ...DUEL_PRESETS[difficulty] },
            createSeededRng(seed),
          );
          for (const question of questions) {
            expect(question.itemId).not.toBe("IL");
            expect(question.options ?? []).not.toContain("IL");
          }
        }
      }
    }
  });

  test("countries that had Israel as neighbour or look-alike still get a full option set", () => {
    const easyMix = { easy: 60, medium: 30, hard: 10 };
    // The city quiz asks for cities, not countries.
    for (const id of QUIZ_IDS.filter((quizId) => quizId !== "cities")) {
      for (const difficulty of ["easy", "medium"] as const) {
        const preset = DUEL_PRESETS[difficulty];
        const questions = QUIZ_REGISTRY[id].definition.buildQuestions(
          { count: 190, mix: easyMix, answerModes: preset.answerModes },
          createSeededRng(5),
        );
        const wanted = difficulty === "easy" ? 4 : 6;
        const neighbours = questions.filter((q) =>
          ["EG", "CY", "JO", "LB", "PS"].includes(q.itemId),
        );
        // Without this the loop below could pass without checking anything.
        expect(neighbours.length, `${id} ${difficulty}`).toBeGreaterThanOrEqual(3);
        for (const question of neighbours) {
          expect(question.options).toHaveLength(wanted);
          expect(new Set(question.options).size).toBe(wanted);
        }
      }
    }
  });
});
