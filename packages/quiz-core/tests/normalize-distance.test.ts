import { describe, expect, test } from "vitest";
import { damerauLevenshtein } from "../src/answer/distance";
import { normalize } from "../src/answer/normalize";

describe("normalize", () => {
  test("accents, case, punctuation, ligatures", () => {
    expect(normalize("Côte d’Ivoire")).toBe("cote d ivoire");
    expect(normalize("  COTE-D'IVOIRE ")).toBe("cote d ivoire");
    expect(normalize("São Tomé & Príncipe")).toBe("sao tome principe");
    expect(normalize("Großbritannien")).toBe("grossbritannien");
    expect(normalize("Færøer")).toBe("faeroer");
    expect(normalize("Türkiye")).toBe("turkiye");
    expect(normalize("St. Lucia")).toBe("st lucia");
  });
});

describe("normalize, Arabic", () => {
  test("hamzas, vowel signs, stretching strokes and look-alike endings", () => {
    expect(normalize("أَلْمانيا")).toBe(normalize("المانيا"));
    expect(normalize("سورية")).toBe(normalize("سوريه"));
    expect(normalize("مـصـر")).toBe(normalize("مصر"));
    expect(normalize("موسكى")).toBe(normalize("موسكي"));
  });
});

describe("damerauLevenshtein", () => {
  test("basic edits", () => {
    expect(damerauLevenshtein("iran", "iran")).toBe(0);
    expect(damerauLevenshtein("iran", "irak")).toBe(1);
    expect(damerauLevenshtein("niger", "nigeria")).toBe(2);
    expect(damerauLevenshtein("austria", "australia")).toBe(2);
    expect(damerauLevenshtein("", "abc")).toBe(3);
  });

  test("a swap of neighbours costs 1", () => {
    expect(damerauLevenshtein("chad", "cahd")).toBe(1);
    expect(damerauLevenshtein("germnay", "germany")).toBe(1);
  });

  test("stops early above max", () => {
    expect(damerauLevenshtein("abcdef", "uvwxyz", 1)).toBe(2);
    expect(damerauLevenshtein("a", "abcd", 1)).toBe(2);
  });
});
