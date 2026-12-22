import {
  getCity,
  isCityPrompt,
  type CityPointPrompt,
  type CityPrompt,
  type GeoPoint,
} from "../logic";

/** What the city view can show: a city by id (local games) or only its position (online duels). */
export type CityViewPrompt = CityPrompt | CityPointPrompt;

export function isCityViewPrompt(prompt: unknown): prompt is CityViewPrompt {
  if (isCityPrompt(prompt)) return true;
  return (
    typeof prompt === "object" &&
    prompt !== null &&
    "kind" in prompt &&
    prompt.kind === "city-point" &&
    "lon" in prompt &&
    typeof prompt.lon === "number" &&
    "lat" in prompt &&
    typeof prompt.lat === "number"
  );
}

/** Where to put the marker, or undefined for an unknown city. */
export function targetPoint(prompt: CityViewPrompt): GeoPoint | undefined {
  if (prompt.kind === "city-point") return { lon: prompt.lon, lat: prompt.lat };
  return getCity(prompt.cityId);
}
