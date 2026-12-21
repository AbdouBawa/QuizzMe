import { describe, expect, test } from "vitest";
import { MAP_SHAPE_KEYS } from "../src/logic";
import { loadWorld, WORLD_SIZE } from "../src/view/world-geometry";
import { computeViewBox } from "../src/view/zoom";

describe("loadWorld", () => {
  test("projects every shape inside the world and finds every mapped country", async () => {
    const shapes = await loadWorld();
    expect(shapes).toHaveLength(241);
    const keys = new Set(shapes.map((shape) => shape.key));
    for (const key of MAP_SHAPE_KEYS.values()) expect(keys.has(key), key).toBe(true);
    for (const shape of shapes) {
      const [[x0, y0], [x1, y1]] = shape.mainBounds;
      expect(x0).toBeGreaterThanOrEqual(-1);
      expect(y0).toBeGreaterThanOrEqual(-1);
      expect(x1).toBeLessThanOrEqual(WORLD_SIZE.width + 1);
      expect(y1).toBeLessThanOrEqual(WORLD_SIZE.height + 1);
    }
  });

  test("zooms on the mainland, not on overseas parts", async () => {
    const shapes = await loadWorld();
    const usa = shapes.find((shape) => shape.key === MAP_SHAPE_KEYS.get("US"));
    expect(usa).toBeDefined();
    if (!usa) return;
    const box = computeViewBox(usa.mainBounds, WORLD_SIZE);
    expect(box.width).toBeLessThan(WORLD_SIZE.width * 0.75);
  });

  test("returns the same promise on every call", () => {
    expect(loadWorld()).toBe(loadWorld());
  });
});
