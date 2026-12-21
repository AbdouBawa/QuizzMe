// Generator: writes packages/quizzes/map/src/data/map-neighbors.json, the countries next to every
// map country, best first: countries sharing a border (topojson-client `neighbors`, nearest
// centroid first), then the nearest other countries by centroid distance until MAX_NEAR entries.
// Island states thus get their closest countries. Reads world-atlas/countries-50m.json and
// map-countries.json (written by generate-map-ids.mjs).
// Usage: npm run generate:neighbors -w @quizzme/quiz-map
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const mapPkg = join(repoRoot, "packages", "quizzes", "map");
const require = createRequire(join(mapPkg, "package.json"));
const keysFile = join(mapPkg, "src", "data", "map-countries.json");
const outFile = join(mapPkg, "src", "data", "map-neighbors.json");

/** Minimum entries per country (neighbors first, then nearest by centroid). */
const MAX_NEAR = 8;

/** @typedef {{ id?: string, properties?: { name?: string } }} Shape */
/** @typedef {{ objects: { countries: { geometries: Shape[] } } }} Atlas */
/** @typedef {[number, number]} Point */
/**
 * The parts of topojson-client and d3-geo used here.
 * @typedef {{ neighbors(objects: Shape[]): number[][], feature(topology: Atlas, object: Shape): object }} Topojson
 * @typedef {{ geoCentroid(object: object): Point, geoDistance(a: Point, b: Point): number }} GeoLib
 */

/** @type {unknown} */
const topojsonModule = require("topojson-client");
const topojson = /** @type {Topojson} */ (topojsonModule);
/** @type {unknown} */
const d3Module = await import(pathToFileURL(require.resolve("d3-geo")).href);
const d3 = /** @type {GeoLib} */ (d3Module);

/**
 * @param {string} text
 * @returns {unknown}
 */
const parseJson = (text) => JSON.parse(text);

/** @returns {Map<string, string>} shape key → country id */
function idByKey() {
  const table = parseJson(readFileSync(keysFile, "utf8"));
  if (typeof table !== "object" || table === null) throw new Error("Bad map-countries.json");
  return new Map(Object.entries(table).map(([id, key]) => [String(key), id]));
}

const atlas = /** @type {Atlas} */ (
  parseJson(readFileSync(require.resolve("world-atlas/countries-50m.json"), "utf8"))
);
const shapes = atlas.objects.countries.geometries;
const byKey = idByKey();
/** @param {Shape} shape */
const countryOf = (shape) => byKey.get(shape.id ?? shape.properties?.name ?? "");

/** @type {Map<string, Point>} */
const centroid = new Map();
shapes.forEach((shape) => {
  const id = countryOf(shape);
  if (id) centroid.set(id, d3.geoCentroid(topojson.feature(atlas, shape)));
});

/**
 * @param {string} a
 * @param {string} b
 */
function distance(a, b) {
  const from = centroid.get(a);
  const to = centroid.get(b);
  return from && to ? d3.geoDistance(from, to) : Number.POSITIVE_INFINITY;
}

/** @type {Map<string, Set<string>>} */
const borders = new Map();
topojson.neighbors(shapes).forEach((indexes, index) => {
  const id = countryOf(/** @type {Shape} */ (shapes[index]));
  if (!id) return;
  const set = borders.get(id) ?? new Set();
  for (const other of indexes.map((i) => countryOf(/** @type {Shape} */ (shapes[i])))) {
    if (other && other !== id) set.add(other);
  }
  borders.set(id, set);
});

const ids = [...centroid.keys()].toSorted();
/** @type {Record<string, string[]>} */
const result = {};
for (const id of ids) {
  /** @param {string} a @param {string} b */
  const nearestFirst = (a, b) => distance(id, a) - distance(id, b);
  const neighbors = [...(borders.get(id) ?? [])].toSorted(nearestFirst);
  const nearest = ids
    .filter((other) => other !== id && !neighbors.includes(other))
    .toSorted(nearestFirst)
    .slice(0, Math.max(0, MAX_NEAR - neighbors.length));
  result[id] = [...neighbors, ...nearest];
}
writeFileSync(outFile, `${JSON.stringify(result, null, 2)}\n`);
const sample = ["DE", "NO", "JP", "NZ"].map((id) => `${id}: ${(result[id] ?? []).join(" ")}`);
console.log(`Wrote ${String(ids.length)} countries\n${sample.join("\n")}`);
