import { WORLD_SIZE, type MapShape } from "./world-geometry";
import { needsDot, needsRing, ringRadius, viewBoxWithContext, type ViewBox } from "./zoom";

interface Circle {
  readonly cx: number;
  readonly cy: number;
  readonly r: number;
}

export interface Focus {
  readonly viewBox: ViewBox;
  /** Around small countries, so they are found at once. */
  readonly ring: Circle | null;
  /** On top of tiny countries that would only be a few pixels wide. */
  readonly dot: Circle | null;
}

const WHOLE_WORLD: ViewBox = { x: 0, y: 0, ...WORLD_SIZE };

/** Shapes from this area on (SVG units) are big enough to find your way by. */
const LANDMARK_AREA = 20;

/** View box and markers around the largest shape of the target country. */
export function focusOn(shapes: readonly MapShape[], targetKey: string | undefined): Focus {
  const targets = shapes.filter((shape) => shape.key === targetKey);
  const main = targets.reduce<MapShape | null>(
    (best, shape) => (best === null || shape.mainArea > best.mainArea ? shape : best),
    null,
  );
  if (main === null) return { viewBox: WHOLE_WORLD, ring: null, dot: null };
  const viewBox = viewBoxWithContext(
    main.mainBounds,
    shapes
      .filter((shape) => shape.key !== targetKey && shape.mainArea > LANDMARK_AREA)
      .map((shape) => shape.mainBounds),
    WORLD_SIZE,
  );
  const { mainBounds: bounds } = main;
  const [[x0, y0], [x1, y1]] = bounds;
  const center = { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
  return {
    viewBox,
    ring: needsRing(bounds, viewBox) ? { ...center, r: ringRadius(bounds, viewBox) } : null,
    dot: needsDot(bounds, viewBox) ? { ...center, r: viewBox.width * 0.01 } : null,
  };
}
