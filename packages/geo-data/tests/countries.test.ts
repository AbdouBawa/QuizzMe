import { describe, expect, test } from "vitest";
import { countries, EXCLUDED_COUNTRY_IDS, getCountry, parseCountries } from "../src/countries";
import { countryName, countryNameEntries } from "../src/names";
import de from "../src/data/names/de.json";
import en from "../src/data/names/en.json";
import fr from "../src/data/names/fr.json";

describe("countries", () => {
  test("196 unique countries with valid ids, levels and continents", () => {
    expect(countries).toHaveLength(196);
    expect(new Set(countries.map((c) => c.id)).size).toBe(196);
    const regions = new Intl.DisplayNames(["en"], { type: "region", fallback: "none" });
    for (const country of countries) expect(regions.of(country.id), country.id).toBeTruthy();
  });

  test("Israel is excluded from the country list (user decision)", () => {
    expect(EXCLUDED_COUNTRY_IDS).toEqual(["IL"]);
    expect(getCountry("IL")).toBeUndefined();
    expect(countries.some((c) => c.id === "IL")).toBe(false);
    expect(countryNameEntries().some((entry) => entry.id === "IL")).toBe(false);
  });

  test("every level has enough countries for a duel", () => {
    for (const level of ["easy", "medium", "hard"] as const) {
      expect(countries.filter((c) => c.level === level).length).toBeGreaterThanOrEqual(30);
    }
  });

  test("lookup and continent", () => {
    expect(getCountry("TD")).toMatchObject({ continent: "africa", level: "hard" });
    expect(getCountry("DE")?.level).toBe("easy");
    expect(getCountry("XX")).toBeUndefined();
  });

  test("parseCountries rejects bad rows", () => {
    expect(() => parseCountries("europe", [{ id: "de", level: "easy", aliases: {} }])).toThrow(
      'Invalid country id "de"',
    );
    expect(() => parseCountries("europe", [{ id: "DE", level: "trivial", aliases: {} }])).toThrow(
      'Invalid level "trivial" for DE',
    );
  });
});

describe("names", () => {
  test("static tables cover every country in de, en and fr", () => {
    for (const table of [de, en, fr] as Record<string, string>[]) {
      // The generated tables still list excluded countries; they are never read (see countries.ts).
      const ids = Object.keys(table).filter((id) => !EXCLUDED_COUNTRY_IDS.includes(id));
      expect(ids.toSorted()).toEqual(countries.map((c) => c.id));
    }
  });

  test("localized names with hand-fixed labels", () => {
    expect(["de", "en", "fr"].map((l) => countryName("TD", l))).toEqual([
      "Tschad",
      "Chad",
      "Tchad",
    ]);
    expect(countryName("CD", "en")).toBe("DR Congo");
    expect(countryName("CG", "de")).toBe("Republik Kongo");
    expect(countryName("BA", "en")).toBe("Bosnia and Herzegovina");
    expect(countryName("DE", "de-AT")).toBe("Deutschland");
    expect(countryName("DE", "es")).toBe("Germany");
    expect(countryName("ZZ", "de")).toBe("ZZ");
  });

  test("name entries contain names of all locales plus aliases", () => {
    const us = countryNameEntries().find((entry) => entry.id === "US");
    expect(us?.names).toEqual(
      expect.arrayContaining(["Vereinigte Staaten", "United States", "États-Unis", "USA"]),
    );
    const nl = countryNameEntries().find((entry) => entry.id === "NL");
    expect(nl?.names).toEqual(expect.arrayContaining(["Holland", "Hollande", "Pays-Bas"]));
  });
});
