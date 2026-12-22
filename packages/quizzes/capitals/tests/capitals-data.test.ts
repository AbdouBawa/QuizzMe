import { countries, NAME_LOCALES } from "@quizzme/geo-data";
import { normalize } from "@quizzme/quiz-core";
import { describe, expect, test } from "vitest";
import { CAPITALS, capitalName, capitalNameEntries, capitalNameIndex } from "../src/logic";

describe("capitals data", () => {
  test("every country has exactly one capital row", () => {
    expect([...CAPITALS.keys()].toSorted()).toEqual(countries.map((country) => country.id));
  });

  test("every capital has a non-empty name in every language", () => {
    for (const capital of CAPITALS.values()) {
      for (const locale of NAME_LOCALES) {
        expect(capital.names[locale].length, `${capital.countryId}/${locale}`).toBeGreaterThan(0);
        for (const name of capital.names[locale]) expect(name.trim()).not.toBe("");
      }
    }
  });

  test("latlng is in range", () => {
    for (const { countryId, latlng } of CAPITALS.values()) {
      const [lat, lng] = latlng;
      expect(Math.abs(lat), countryId).toBeLessThanOrEqual(90);
      expect(Math.abs(lng), countryId).toBeLessThanOrEqual(180);
    }
  });

  test("no normalized capital name belongs to two countries", () => {
    const owner = new Map<string, string>();
    const clashes: string[] = [];
    for (const entry of capitalNameEntries()) {
      for (const key of new Set(entry.names.map(normalize))) {
        const other = owner.get(key);
        if (other !== undefined && other !== entry.id) clashes.push(`${key}: ${other}/${entry.id}`);
        owner.set(key, entry.id);
      }
    }
    expect(clashes).toEqual([]);
  });

  test("every name and alias resolves to its own country", () => {
    const index = capitalNameIndex();
    for (const entry of capitalNameEntries()) {
      for (const name of entry.names) expect(index.match(name), name).toBe(entry.id);
    }
  });

  test("display names as German, English and French speakers know them", () => {
    expect(capitalName("CN", "de")).toBe("Peking");
    expect(capitalName("CN", "en")).toBe("Beijing");
    expect(capitalName("IN", "de")).toBe("Neu-Delhi");
    expect(capitalName("RU", "de")).toBe("Moskau");
    expect(capitalName("PL", "de")).toBe("Warschau");
    expect(capitalName("IT", "de")).toBe("Rom");
    expect(capitalName("EG", "de")).toBe("Kairo");
    expect(capitalName("US", "de")).toBe("Washington, D.C.");
    expect(capitalName("DK", "fr")).toBe("Copenhague");
    expect(capitalName("DE", "ar")).toBe("برلين");
    expect(capitalName("DZ", "ar")).toBe("الجزائر العاصمة");
    expect(capitalName("DK", "de-AT")).toBe("Kopenhagen");
    expect(capitalName("DK", "xx")).toBe("Copenhagen");
    expect(capitalName("ZZ", "de")).toBe("ZZ");
  });

  test("countries with more than one capital accept each of them", () => {
    const index = capitalNameIndex();
    for (const name of ["Sucre", "La Paz"]) expect(index.match(name)).toBe("BO");
    for (const name of ["Pretoria", "Kapstadt", "Cape Town", "Bloemfontein"]) {
      expect(index.match(name)).toBe("ZA");
    }
    expect(index.match("Kingston")).toBe("JM");
    expect(index.match("Kingstown")).toBe("VC");
  });
});
