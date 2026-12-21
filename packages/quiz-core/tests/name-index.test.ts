import { describe, expect, test } from "vitest";
import { createNameIndex, typoTolerance } from "../src/answer/name-index";

const index = createNameIndex([
  { id: "IR", names: ["Iran"] },
  { id: "IQ", names: ["Irak", "Iraq"] },
  { id: "NE", names: ["Niger"] },
  { id: "NG", names: ["Nigeria", "Nigéria"] },
  { id: "AT", names: ["Österreich", "Austria", "Autriche"] },
  { id: "AU", names: ["Australien", "Australia", "Australie"] },
  { id: "TD", names: ["Tschad", "Chad", "Tchad"] },
  { id: "US", names: ["Vereinigte Staaten", "United States", "USA"] },
  { id: "NL", names: ["Niederlande", "Netherlands", "Holland"] },
  { id: "CI", names: ["Côte d’Ivoire", "Elfenbeinküste", "Ivory Coast"] },
]);

describe("match", () => {
  test("tolerance scales with the candidate length", () => {
    expect(typoTolerance("chad")).toBe(0);
    expect(typoTolerance("nigeria")).toBe(1);
    expect(typoTolerance("australia")).toBe(2);
  });

  test("Iran / Irak: exact wins, short names allow no typo", () => {
    expect(index.match("Iran")).toBe("IR");
    expect(index.match("irak")).toBe("IQ");
    expect(index.match("Iraq")).toBe("IQ");
    expect(index.match("Irn")).toBeNull();
    expect(index.match("Iram")).toBeNull();
  });

  test("Niger / Nigeria: exact wins, ambiguous typo is rejected", () => {
    expect(index.match("Niger")).toBe("NE");
    expect(index.match("Nigeria")).toBe("NG");
    expect(index.match("Nigerai")).toBe("NG");
    expect(index.match("Nigera")).toBeNull();
  });

  test("Austria / Australia", () => {
    expect(index.match("Austria")).toBe("AT");
    expect(index.match("Australia")).toBe("AU");
    expect(index.match("Austalia")).toBe("AU");
    expect(index.match("Austrlia")).toBeNull(); // 1 from Austria and from Australia
    expect(index.match("Austira")).toBe("AT");
  });

  test("aliases in several languages, accents and case", () => {
    expect(["Tschad", "Chad", "TCHAD", "tschad"].map((n) => index.match(n))).toEqual([
      "TD",
      "TD",
      "TD",
      "TD",
    ]);
    expect(index.match("usa")).toBe("US");
    expect(index.match("Holland")).toBe("NL");
    expect(index.match("cote divoire")).toBe("CI");
    expect(index.match("COTE D'IVOIRE")).toBe("CI");
    expect(index.match("Elfenbeinkuste")).toBe("CI");
  });

  test("empty and unknown input", () => {
    expect(index.match("")).toBeNull();
    expect(index.match("  !! ")).toBeNull();
    expect(index.match("Atlantis")).toBeNull();
  });

  test("a name shared by two items is ambiguous", () => {
    const shared = createNameIndex([
      { id: "A", names: ["Kongo"] },
      { id: "B", names: ["Kongo"] },
    ]);
    expect(shared.match("Kongo")).toBeNull();
  });
});

describe("search", () => {
  test("prefix first, one hit per item, limit", () => {
    const hits = index.search("aus");
    expect(hits.map((h) => h.id).toSorted()).toEqual(["AT", "AU"]);
    expect(index.search("a", 2)).toHaveLength(2);
    expect(new Set(index.search("n").map((h) => h.id)).size).toBe(index.search("n").length);
  });

  test("matches word starts, accents and small typos", () => {
    expect(index.search("coast").map((h) => h.id)).toEqual(["CI"]);
    expect(index.search("elfenbein")[0]).toEqual({ id: "CI", name: "Elfenbeinküste" });
    expect(index.search("elfenbien").map((h) => h.id)).toEqual(["CI"]);
    expect(index.search("")).toEqual([]);
  });

  test("exact name ranks before longer prefix matches", () => {
    expect(index.search("niger")[0]?.id).toBe("NE");
  });
});
