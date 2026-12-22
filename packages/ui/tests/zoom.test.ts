import { describe, expect, test } from "vitest";
import {
  computeViewBox,
  needsDot,
  needsRing,
  ringRadius,
  toViewBoxAttribute,
  type Bounds,
} from "../src/world-map/zoom";

const world = { width: 960, height: 720 };

describe("computeViewBox", () => {
  test("small target: minimum span, 4:3, centered", () => {
    const box = computeViewBox(
      [
        [480, 360],
        [482, 362],
      ],
      world,
    );
    expect(box.width).toBeCloseTo(960 * 0.14);
    expect(box.width / box.height).toBeCloseTo(4 / 3);
    expect(box.x + box.width / 2).toBeCloseTo(481);
    expect(box.y + box.height / 2).toBeCloseTo(361);
  });

  test("medium target: 2.4 times its size", () => {
    const box = computeViewBox(
      [
        [400, 300],
        [500, 340],
      ],
      world,
    );
    expect(box.width).toBeCloseTo(240);
    expect(box.height).toBeCloseTo(180);
  });

  test("tall target: height decides", () => {
    const box = computeViewBox(
      [
        [400, 200],
        [420, 300],
      ],
      world,
    );
    expect(box.height).toBeCloseTo(240);
    expect(box.width).toBeCloseTo(320);
  });

  test("clamped inside the world near the edge", () => {
    const box = computeViewBox(
      [
        [0, 0],
        [10, 10],
      ],
      world,
    );
    expect(box.x).toBe(0);
    expect(box.y).toBe(0);
    const right = computeViewBox(
      [
        [955, 715],
        [960, 720],
      ],
      world,
    );
    expect(right.x + right.width).toBeCloseTo(960);
    expect(right.y + right.height).toBeCloseTo(720);
  });

  test("huge target: never larger than the world", () => {
    const box = computeViewBox(
      [
        [0, 100],
        [960, 600],
      ],
      world,
    );
    expect(box).toEqual({ x: 0, y: 0, width: 960, height: 720 });
  });
});

describe("ringRadius", () => {
  const tiny: Bounds = [
    [100, 100],
    [101, 101],
  ];
  test("at least 6 % of the view box width", () => {
    const box = computeViewBox(tiny, world);
    expect(ringRadius(tiny, box)).toBeCloseTo(box.width * 0.06);
  });

  test("encloses a larger target", () => {
    const target: Bounds = [
      [400, 300],
      [500, 340],
    ];
    const box = computeViewBox(target, world);
    expect(ringRadius(target, box)).toBeGreaterThan(Math.hypot(100, 40) / 2);
  });
});

const square = (size: number): Bounds => [
  [400, 300],
  [400 + size, 300 + size],
];

describe("markers", () => {
  // The smallest view is 134 wide, so these are about 0.7 %, 7 % and 25 % of the picture.
  test.each([
    [1, true, true],
    [10, true, false],
    [100, false, false],
  ])("a country %i wide: ring %s, dot %s", (size, ring, dot) => {
    const target = square(size);
    const box = computeViewBox(target, world);
    expect(needsRing(target, box)).toBe(ring);
    expect(needsDot(target, box)).toBe(dot);
  });
});

test("toViewBoxAttribute", () => {
  expect(toViewBoxAttribute({ x: 1, y: 2.25, width: 3, height: 4 })).toBe("1.0 2.3 3.0 4.0");
});
