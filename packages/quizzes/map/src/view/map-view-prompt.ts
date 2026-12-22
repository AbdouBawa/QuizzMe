import { isMapPrompt, mapShapeKey, shapeKeyOfRef, type MapPrompt } from "../logic";

/**
 * What the map view can show: a country by id (local games) or the number of its shape
 * (online duels, so the question does not carry the solution).
 */
export type MapViewPrompt = MapPrompt | { readonly kind: "map-shape"; readonly shape: string };

export function isMapViewPrompt(prompt: unknown): prompt is MapViewPrompt {
  if (isMapPrompt(prompt)) return true;
  return (
    typeof prompt === "object" &&
    prompt !== null &&
    "kind" in prompt &&
    prompt.kind === "map-shape" &&
    "shape" in prompt &&
    typeof prompt.shape === "string"
  );
}

/** Key of the shape to mark, or undefined if it is not on the map. */
export function targetShapeKey(prompt: MapViewPrompt): string | undefined {
  return prompt.kind === "map" ? mapShapeKey(prompt.countryId) : shapeKeyOfRef(prompt.shape);
}
