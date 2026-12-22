import { getCountry } from "@quizzme/geo-data";
import { describe, expect, test } from "vitest";
import { cities, cityName, cityNameIndex } from "../src/logic";

// The rules of docs/research/staedte-liste.md.
const fames = (level: string) =>
  cities.filter((city) => city.level === level).map((city) => city.fame);

describe("city pool", () => {
  test("exactly 120 cities with unique ids", () => {
    expect(cities).toHaveLength(120);
    expect(new Set(cities.map((city) => city.id)).size).toBe(120);
  });

  test("at most 5 per country, Hong Kong and Macau count as China, no Israel", () => {
    const perCountry = new Map<string, number>();
    for (const { country } of cities) perCountry.set(country, (perCountry.get(country) ?? 0) + 1);
    expect(Math.max(...perCountry.values())).toBeLessThanOrEqual(5);
    expect(["IL", "HK", "MO"].filter((code) => perCountry.has(code))).toEqual([]);
    expect(cities.find((city) => city.id === "hongkong")?.country).toBe("CN");
  });

  test("every city has a known country, a position and a name in every language", () => {
    for (const city of cities) {
      expect(getCountry(city.country), city.id).toBeDefined();
      expect(Math.abs(city.lon)).toBeLessThanOrEqual(180);
      expect(Math.abs(city.lat)).toBeLessThanOrEqual(90);
      // Two decimals: this is all the online prompt gives away.
      expect([city.lon, city.lat].map((value) => Number(value.toFixed(2)))).toEqual([
        city.lon,
        city.lat,
      ]);
      for (const locale of ["de", "en", "ar"]) {
        expect(cityName(city.id, locale).trim(), `${city.id} ${locale}`).not.toBe("");
        expect(cityName(city.id, locale)).not.toBe(city.id);
      }
    }
  });

  test("every name and alias leads to exactly its own city, also after normalizing", () => {
    const index = cityNameIndex();
    for (const { id, names, aliases } of cities) {
      for (const name of [names.de, names.en, names.ar, ...aliases]) {
        expect(index.match(name), name).toBe(id);
      }
    }
  });

  test("usual spellings from other languages and short forms count", () => {
    const index = cityNameIndex();
    const spellings = {
      ulanbator: ["Ulan Bator", "Ulan-Bator"],
      krakow: ["Cracow", "Krakow"],
      rome: ["Roma"],
      prague: ["Praha"],
      warsaw: ["Warszawa"],
      moscow: ["Moskva"],
      losangeles: ["LA", "L.A."],
      kyiv: ["Kiew", "Kiev"],
      lisbon: ["Lisboa"],
      havana: ["La Habana"],
    };
    for (const [id, names] of Object.entries(spellings)) {
      for (const name of names) expect(index.match(name), name).toBe(id);
    }
  });

  test("40 easy, 40 medium, 40 hard; the best known are the easy ones", () => {
    expect([fames("easy"), fames("medium"), fames("hard")].map((list) => list.length)).toEqual([
      40, 40, 40,
    ]);
    expect(Math.min(...fames("easy"))).toBeGreaterThanOrEqual(Math.max(...fames("medium")));
    expect(Math.min(...fames("medium"))).toBeGreaterThanOrEqual(Math.max(...fames("hard")));
  });
});
