import { countries } from "@quizzme/geo-data";
import { describe, expect, test } from "vitest";
import atlas from "world-atlas/countries-50m.json";
import { EXCLUDED_FROM_MAP, MAP_SHAPE_KEYS } from "../src/logic";

/** Shapes without an ISO id that are deliberately not quiz countries. */
const SKIPPED_SHAPES = ["Somaliland", "N. Cyprus", "Indian Ocean Ter.", "Siachen Glacier"];

const shapeKeys = atlas.objects.countries.geometries.map((shape) =>
  "id" in shape ? shape.id : shape.properties.name,
);

describe("map data", () => {
  test("every shape has an id or is a known exception", () => {
    const withoutId = atlas.objects.countries.geometries
      .filter((shape) => !("id" in shape))
      .map((shape) => shape.properties.name)
      .toSorted();
    expect(withoutId).toEqual(["Kosovo", ...SKIPPED_SHAPES].toSorted());
  });

  test("every mapped country points to an existing shape", () => {
    for (const [countryId, key] of MAP_SHAPE_KEYS) {
      expect(shapeKeys, countryId).toContain(key);
    }
  });

  test("no shape belongs to two countries", () => {
    const keys = [...MAP_SHAPE_KEYS.values()];
    expect(new Set(keys).size).toBe(keys.length);
  });

  test("countries without a shape are exactly EXCLUDED_FROM_MAP", () => {
    const missing = countries.map((c) => c.id).filter((id) => !MAP_SHAPE_KEYS.has(id));
    expect(missing).toEqual([...EXCLUDED_FROM_MAP]);
    expect(EXCLUDED_FROM_MAP).toContain("TV");
  });

  test("only geo-data countries are mapped", () => {
    const ids = new Set(countries.map((c) => c.id));
    for (const countryId of MAP_SHAPE_KEYS.keys()) expect(ids.has(countryId), countryId).toBe(true);
  });

  test("spot checks", () => {
    expect(MAP_SHAPE_KEYS.get("DE")).toBe("276");
    expect(MAP_SHAPE_KEYS.get("XK")).toBe("Kosovo");
    expect(MAP_SHAPE_KEYS.get("VA")).toBe("336");
  });
});
