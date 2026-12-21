// One-off generator: writes packages/quizzes/map/src/data/map-countries.json, which maps every
// country of @quizzme/geo-data to its shape key in world-atlas/countries-50m.json.
// The shape key is the ISO 3166-1 numeric id; shapes without one (Kosovo) use their name.
// Usage: npm run generate -w @quizzme/quiz-map
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import countriesLib from "i18n-iso-countries";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(join(repoRoot, "packages", "quizzes", "map", "package.json"));
const countriesDir = join(repoRoot, "packages", "geo-data", "src", "data", "countries");
const outFile = join(repoRoot, "packages", "quizzes", "map", "src", "data", "map-countries.json");

/** Shapes without an ISO numeric id that stand for a country of geo-data. */
const BY_NAME = new Map([["Kosovo", "XK"]]);
/** Shapes without an id that are deliberately not quiz countries (disputed or tiny areas). */
const SKIPPED = ["Somaliland", "N. Cyprus", "Indian Ocean Ter.", "Siachen Glacier"];

/**
 * @param {string} text
 * @returns {unknown}
 */
const parseJson = (text) => JSON.parse(text);

/**
 * @param {unknown} row
 * @returns {row is { id: string }}
 */
const isIdRow = (row) =>
  typeof row === "object" && row !== null && "id" in row && typeof row.id === "string";

/** @returns {Set<string>} */
function geoDataIds() {
  return new Set(
    readdirSync(countriesDir)
      .filter((file) => file.endsWith(".json"))
      .flatMap((file) => {
        const rows = parseJson(readFileSync(join(countriesDir, file), "utf8"));
        if (!Array.isArray(rows) || !rows.every(isIdRow)) throw new Error(`Bad rows in ${file}`);
        return rows.map((row) => row.id);
      }),
  );
}

/** @returns {{ id?: string, properties: { name: string } }[]} */
function shapes() {
  const atlas =
    /** @type {{ objects: { countries: { geometries: { id?: string, properties: { name: string } }[] } } }} */ (
      parseJson(readFileSync(require.resolve("world-atlas/countries-50m.json"), "utf8"))
    );
  return atlas.objects.countries.geometries;
}

const known = geoDataIds();
/** @type {Record<string, string>} */
const table = {};
for (const shape of shapes()) {
  const name = shape.properties.name;
  const key = shape.id ?? name;
  const alpha2 = shape.id ? countriesLib.numericToAlpha2(shape.id) : BY_NAME.get(name);
  if (!shape.id && !alpha2 && !SKIPPED.includes(name)) throw new Error(`Unknown shape ${name}`);
  if (alpha2 && known.has(alpha2)) table[alpha2] = key;
}
const sorted = Object.fromEntries(Object.entries(table).toSorted(([a], [b]) => a.localeCompare(b)));
writeFileSync(outFile, `${JSON.stringify(sorted, null, 2)}\n`);
const missing = [...known].filter((id) => !(id in sorted)).toSorted();
console.log(
  `Wrote ${String(Object.keys(sorted).length)} countries; not on the map: ${missing.join(", ")}`,
);
