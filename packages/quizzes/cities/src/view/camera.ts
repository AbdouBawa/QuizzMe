// The part of the world the city map shows, as pure math: start crop, zoom and drag.
import { WORLD_SIZE } from "@quizzme/ui/world-map";

/** Centre and width of the visible part in SVG units; the height follows the box on screen. */
export interface Camera {
  readonly x: number;
  readonly y: number;
  readonly width: number;
}

export const MIN_WIDTH = 14;
export const MAX_WIDTH = WORLD_SIZE.width * 1.1;
/** One press on the zoom button. */
export const ZOOM_STEP = 0.6;

const KM_PER_UNIT = 40_030 / WORLD_SIZE.width;
const HOME_MIN = 95;
const HOME_MAX = 230;

const clamp = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), max);

/**
 * The start crop: lonely cities get a wider view, so that some coast or border is in sight.
 * `neighborKm` is the distance to a few cities away; `aspect` is width / height of the box.
 */
export function homeCamera(
  [x, y]: readonly [number, number],
  neighborKm: number,
  aspect: number,
): Camera {
  const wanted = clamp((neighborKm / KM_PER_UNIT) * 2.4, HOME_MIN, HOME_MAX);
  // A wide box must not cut the crop down to a thin strip.
  const width = Math.max(wanted, wanted * 0.6 * aspect);
  return { x, y, width: clamp(width, MIN_WIDTH, MAX_WIDTH) };
}

/** A factor below 1 comes closer. */
export const zoomCamera = (camera: Camera, factor: number): Camera => ({
  ...camera,
  width: clamp(camera.width * factor, MIN_WIDTH, MAX_WIDTH),
});

/** Moves the map along with a finger that travelled `dx`, `dy` pixels. */
export const panCamera = (
  camera: Camera,
  [dx, dy]: readonly [number, number],
  unitsPerPixel: number,
): Camera => ({
  ...camera,
  x: clamp(camera.x - dx * unitsPerPixel, 0, WORLD_SIZE.width),
  y: clamp(camera.y - dy * unitsPerPixel, 0, WORLD_SIZE.height),
});
