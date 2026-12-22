import { geoNaturalEarth1, geoPath, type GeoPath } from "d3-geo";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import type { Bounds, Size } from "./zoom";

/** Size of the projected world in SVG units (4:3, the map is centered vertically). */
export const WORLD_SIZE: Size = { width: 960, height: 720 };

/** One projected country shape. `key` matches the values of MAP_SHAPE_KEYS. */
export interface MapShape {
  readonly key: string;
  readonly d: string;
  /** Bounds of the largest polygon (overseas parts and antimeridian pieces are ignored). */
  readonly mainBounds: Bounds;
  readonly mainArea: number;
}

type WorldTopology = Topology<{ countries: GeometryCollection }>;
type CountryFeature = GeoJSON.Feature;

function isWorldTopology(value: unknown): value is WorldTopology {
  if (typeof value !== "object" || value === null) return false;
  if (!("type" in value) || value.type !== "Topology") return false;
  if (!("objects" in value) || typeof value.objects !== "object" || value.objects === null) {
    return false;
  }
  return "countries" in value.objects;
}

function shapeKey(country: CountryFeature): string {
  if (country.id !== undefined) return String(country.id);
  const name: unknown = country.properties?.name;
  return typeof name === "string" ? name : "";
}

/** Bounds and area of the largest polygon of a feature. */
function mainPart(country: CountryFeature, path: GeoPath): { bounds: Bounds; area: number } {
  const { geometry } = country;
  const parts =
    geometry.type === "MultiPolygon"
      ? geometry.coordinates.map((coordinates) => ({ type: "Polygon" as const, coordinates }))
      : [geometry];
  let best = { bounds: path.bounds(country), area: -1 };
  for (const part of parts) {
    const area = path.area(part);
    if (area > best.area) best = { bounds: path.bounds(part), area };
  }
  return best;
}

/** The projected world: country shapes and the projection that places a point on it. */
export interface WorldAtlas {
  readonly shapes: readonly MapShape[];
  /** SVG units of a longitude and latitude. */
  readonly pointOf: (lon: number, lat: number) => readonly [number, number];
}

function project(topology: WorldTopology): WorldAtlas {
  const countries = feature(topology, topology.objects.countries);
  const projection = geoNaturalEarth1().fitSize([WORLD_SIZE.width, WORLD_SIZE.height], countries);
  const path = geoPath(projection);
  const shapes = countries.features.map((country) => {
    const main = mainPart(country, path);
    return {
      key: shapeKey(country),
      d: path(country) ?? "",
      mainBounds: main.bounds,
      mainArea: main.area,
    };
  });
  return { shapes, pointOf: (lon, lat) => projection([lon, lat]) ?? [0, 0] };
}

let atlas: Promise<WorldAtlas> | undefined;
let world: Promise<readonly MapShape[]> | undefined;

/** Loads the 1:50m world (own chunk) and projects it once per page load. */
export function loadWorldAtlas(): Promise<WorldAtlas> {
  atlas ??= import("world-atlas/countries-50m.json")
    .then((module) => {
      const data: unknown = module.default;
      if (!isWorldTopology(data)) throw new Error("world-atlas: unexpected TopoJSON");
      return project(data);
    })
    .catch((error: unknown) => {
      atlas = undefined; // allow another try
      world = undefined;
      throw error;
    });
  return atlas;
}

/** Only the shapes of the atlas. */
export function loadWorld(): Promise<readonly MapShape[]> {
  world ??= loadWorldAtlas().then(({ shapes }) => shapes);
  return world;
}
