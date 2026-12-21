/** Screen-space bounds [[x0, y0], [x1, y1]] as returned by d3-geo's path.bounds(). */
export type Bounds = readonly [readonly [number, number], readonly [number, number]];

export interface Size {
  readonly width: number;
  readonly height: number;
}

export interface ViewBox {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface ZoomOptions {
  /** The view box is this many times as large as the target. */
  readonly padding: number;
  /** Smallest view box width as a share of the world width (keeps tiny countries in context). */
  readonly minSpan: number;
}

export const DEFAULT_ZOOM: ZoomOptions = { padding: 3, minSpan: 0.12 };

/** Width : height of every view box. */
const ASPECT = 4 / 3;

const clamp = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), Math.max(min, max));

/** A 4:3 view box around the target bounds, kept inside the world. */
export function computeViewBox(
  bounds: Bounds,
  world: Size,
  options: ZoomOptions = DEFAULT_ZOOM,
): ViewBox {
  const [[x0, y0], [x1, y1]] = bounds;
  const wanted = Math.max(
    (x1 - x0) * options.padding,
    (y1 - y0) * options.padding * ASPECT,
    world.width * options.minSpan,
  );
  const width = Math.min(wanted, world.width, world.height * ASPECT);
  const height = width / ASPECT;
  const centerX = (x0 + x1) / 2;
  const centerY = (y0 + y1) / 2;
  return {
    x: clamp(centerX - width / 2, 0, world.width - width),
    y: clamp(centerY - height / 2, 0, world.height - height),
    width,
    height,
  };
}

/** Radius of the ring around the target: encloses it, at least 6 % of the view box width. */
export function ringRadius(bounds: Bounds, viewBox: ViewBox): number {
  const [[x0, y0], [x1, y1]] = bounds;
  const enclosing = Math.hypot(x1 - x0, y1 - y0) / 2 + viewBox.width * 0.02;
  return Math.max(enclosing, viewBox.width * 0.06);
}

export const toViewBoxAttribute = (box: ViewBox): string =>
  [box.x, box.y, box.width, box.height].map((value) => value.toFixed(1)).join(" ");
