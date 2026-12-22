import { expect, test } from "vitest";
import { MAP_SHAPE_KEYS } from "../src/logic";
import { focusOn } from "../src/view/focus";
import { loadWorld } from "../src/view/world-geometry";

test("every country is marked and has other land around it", async () => {
  const world = await loadWorld();
  const lost = [...MAP_SHAPE_KEYS].filter(([, key]) => {
    const { viewBox, ring } = focusOn(world, key);
    const target = world.find((shape) => shape.key === key);
    if (target === undefined) return true;
    const neighbours = world.filter(
      ({ key: other, mainArea, mainBounds: [[x0, y0], [x1, y1]] }) => {
        const inside = x1 > viewBox.x && x0 < viewBox.x + viewBox.width;
        return (
          inside &&
          y1 > viewBox.y &&
          y0 < viewBox.y + viewBox.height &&
          other !== key &&
          mainArea > 20
        );
      },
    );
    const [[left], [right]] = target.mainBounds;
    const visible = ring !== null || (right - left) / viewBox.width > 0.02;
    return neighbours.length < 2 || !visible;
  });
  expect(lost).toEqual([]);
});
