import { describe, expect, test } from "vitest";
import { resolveTypedAnswer } from "@/features/duel/question/resolve-typed-answer";
import { getQuizEntry } from "@/features/duel/registry";

const entry = getQuizEntry("flags");
const submitFor = (typed: string) => resolveTypedAnswer(typed, entry.search(typed, "de", 5));

describe("resolveTypedAnswer (Enter / Antworten in the typing field)", () => {
  test("a partial name submits the first suggestion", () => {
    expect(submitFor("ando")).toBe("Andorra");
    expect(submitFor("ser")).toBe("Serbien");
  });

  test("the submitted suggestion is judged correct", () => {
    const question = {
      index: 0,
      itemId: "AD",
      level: "hard",
      mode: { kind: "type" },
      prompt: { kind: "flag", code: "ad" },
      options: null,
    } as const;
    expect(entry.definition.check(question, { kind: "text", text: submitFor("ando") }, "de")).toBe(
      true,
    );
  });

  test("an explicitly highlighted suggestion wins over the first one", () => {
    const suggestions = entry.search("ma", "de", 5);
    const second = suggestions[1];
    if (!second) throw new Error("need two suggestions");
    expect(resolveTypedAnswer("ma", suggestions, second)).toBe(second.label);
  });

  test("without suggestions the raw text is submitted", () => {
    expect(submitFor("xyzq")).toBe("xyzq");
  });
});
