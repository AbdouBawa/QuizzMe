// Real-data check of answer matching: geo-data names + quiz-core NameIndex
// (geo-data itself may import quiz-core only as types, so this lives in a quiz package).
import { countries, countryNameEntries } from "@quizzme/geo-data";
import { createNameIndex, normalize } from "@quizzme/quiz-core";
import { describe, expect, test } from "vitest";

const entries = countryNameEntries();
const index = createNameIndex(entries);

describe("country names with the real data", () => {
  test("no normalized name belongs to two countries", () => {
    const owner = new Map<string, string>();
    const clashes: string[] = [];
    for (const entry of entries) {
      for (const key of new Set(entry.names.map(normalize))) {
        const other = owner.get(key);
        if (other !== undefined && other !== entry.id) clashes.push(`${key}: ${other}/${entry.id}`);
        owner.set(key, entry.id);
      }
    }
    expect(clashes).toEqual([]);
  });

  test("every display name and alias resolves to its own country", () => {
    for (const entry of entries) {
      for (const name of entry.names) expect(index.match(name), name).toBe(entry.id);
    }
    expect(entries).toHaveLength(countries.length);
  });

  test("near pairs: Iran/Irak, Niger/Nigeria, Austria/Australia", () => {
    expect(index.match("Iran")).toBe("IR");
    expect(index.match("Irak")).toBe("IQ");
    expect(index.match("Iraq")).toBe("IQ");
    expect(index.match("Niger")).toBe("NE");
    expect(index.match("Nigeria")).toBe("NG");
    expect(index.match("Nigera")).toBeNull();
    expect(index.match("Austria")).toBe("AT");
    expect(index.match("Australia")).toBe("AU");
    expect(index.match("Austrlia")).toBeNull();
    expect(index.match("Austalia")).toBe("AU");
  });

  test("aliases across languages", () => {
    expect(["Tschad", "Chad", "Tchad"].map((name) => index.match(name))).toEqual([
      "TD",
      "TD",
      "TD",
    ]);
    expect(index.match("USA")).toBe("US");
    expect(index.match("Holland")).toBe("NL");
    expect(index.match("elfenbeinkuste")).toBe("CI");
    expect(index.match("DR Kongo")).toBe("CD");
    expect(index.match("Kongo")).toBe("CG");
    expect(index.match("Deutschlnad")).toBe("DE");
  });

  test("autocomplete finds countries in every language", () => {
    expect(index.search("deutsch")[0]?.id).toBe("DE");
    expect(index.search("allem")[0]?.id).toBe("DE");
    expect(index.search("tsch").map((hit) => hit.id)).toContain("TD");
  });
});

describe("Arabic country names", () => {
  test("typed Arabic names count with or without article, hamza and dots", () => {
    const typed = [
      ["ألمانيا", "DE"],
      ["المانيا", "DE"],
      ["الصين", "CN"],
      ["صين", "CN"],
      ["سوريه", "SY"],
      ["النيجر", "NE"],
      ["نيجيريا", "NG"],
      ["عمان", "OM"],
      ["أمريكا", "US"],
      // With an article the country does not have.
      ["البيرو", "PE"],
      ["الباكستان", "PK"],
      // Other common names and spellings.
      ["الكونغو", "CG"],
      ["الكونغو الديمقراطية", "CD"],
      ["الإمارات العربية المتحدة", "AE"],
      ["المملكة العربية السعودية", "SA"],
      ["بيلاروسيا", "BY"],
      ["هنغاريا", "HU"],
      ["سيشيل", "SC"],
      ["بيليز", "BZ"],
      ["بينين", "BJ"],
      ["توجو", "TG"],
      ["مونتينيغرو", "ME"],
    ] as const;
    for (const [text, id] of typed) expect(index.match(text), text).toBe(id);
    expect(index.search("الم").map((hit) => hit.id)).toEqual(
      expect.arrayContaining(["DE", "MA", "MX"]),
    );
    expect(index.search("المانيا")[0]?.id).toBe("DE");
    expect(index.search("البير")[0]?.id).toBe("PE");
  });
});
