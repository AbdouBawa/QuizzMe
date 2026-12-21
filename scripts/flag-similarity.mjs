// Generator: writes packages/quizzes/flags/src/data/similar-flags.json, the look-alike flags of
// every country, best first. Hand-curated groups (flag-lookalike-groups.json) come first; the rest
// is filled by a colour test that reads the flag-icons SVGs: each shape's colour is put in a
// colour bucket and weighted by its (bounding box) area, two flags are compared by histogram
// intersection, and the same continent breaks ties.
// Usage: node scripts/flag-similarity.mjs
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const flagsPkg = join(repoRoot, "packages", "quizzes", "flags");
const require = createRequire(join(flagsPkg, "package.json"));
const svgDir = join(dirname(require.resolve("flag-icons/package.json")), "flags", "4x3");
const countriesDir = join(repoRoot, "packages", "geo-data", "src", "data", "countries");
const groupsFile = join(flagsPkg, "src", "data", "flag-lookalike-groups.json");
const outFile = join(flagsPkg, "src", "data", "similar-flags.json");

/** Entries per country. */
const MAX_SIMILAR = 8;
/** Minimum colour similarity (0..1) for a supplemented entry. */
const MIN_COLOUR_SCORE = 0.6;
/** Area share of shapes whose size is not computed (emblems, curves). */
const EMBLEM_AREA = 0.02;
const FULL_AREA = 640 * 480;
/** @type {Map<string, readonly [number, number, number]>} CSS colour names used by flag-icons */
const NAMED = new Map([
  ["red", [255, 0, 0]],
  ["gold", [255, 215, 0]],
  ["gray", [128, 128, 128]],
  ["silver", [192, 192, 192]],
  ["green", [0, 128, 0]],
  ["purple", [128, 0, 128]],
  ["white", [255, 255, 255]],
  ["black", [0, 0, 0]],
]);

/**
 * @param {string} text
 * @returns {unknown}
 */
const parseJson = (text) => JSON.parse(text);

/** @returns {Map<string, string>} country id → continent (file name) */
function continents() {
  /** @type {Map<string, string>} */
  const result = new Map();
  for (const file of readdirSync(countriesDir).filter((name) => name.endsWith(".json"))) {
    const rows = parseJson(readFileSync(join(countriesDir, file), "utf8"));
    if (!Array.isArray(rows)) throw new Error(`Bad rows in ${file}`);
    for (const row of /** @type {unknown[]} */ (rows)) {
      if (typeof row === "object" && row !== null && "id" in row && typeof row.id === "string") {
        result.set(row.id, file.replace(".json", ""));
      }
    }
  }
  return result;
}

/**
 * RGB (0..1) of a CSS colour: a name or #rgb / #rrggbb.
 * @param {string} value
 * @returns {number[] | null}
 */
function rgb(value) {
  const named = NAMED.get(value);
  if (named) return named.map((c) => c / 255);
  const short = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(value);
  const long = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(value);
  const parts = long ? long.slice(1) : short?.slice(1).map((c) => c + c);
  return parts ? parts.map((part) => parseInt(part, 16) / 255) : null;
}

/**
 * Colour bucket of a CSS colour: white, black, gray or a hue range.
 * @param {string} value
 * @returns {string | null}
 */
function bucket(value) {
  const colour = rgb(value);
  if (!colour) return null;
  const [r = 0, g = 0, b = 0] = colour;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const light = (max + min) / 2;
  if (light > 0.88) return "white";
  if (light < 0.12) return "black";
  if (max - min < 0.15) return "gray";
  const d = max - min;
  let hue = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  hue = (hue * 60 + 360) % 360;
  const ranges = [
    [15, "red"],
    [40, "orange"],
    [70, "yellow"],
    [170, "green"],
    [205, "lightblue"],
    [260, "blue"],
    [340, "purple"],
  ];
  const hit = ranges.find(([limit]) => hue < Number(limit));
  return hit ? String(hit[1]) : "red";
}

/**
 * Bounding box area of a path that only uses M, H, V, L, Z (absolute or relative); else null.
 * @param {string} d
 * @returns {number | null}
 */
function pathArea(d) {
  if (/[^MmHhVvLlZz\d\s,.-]/.test(d)) return null;
  const tokens = d.match(/[A-Za-z]|-?\d*\.?\d+/g) ?? [];
  let [x, y, cmd] = [0, 0, "M"];
  const xs = [];
  const ys = [];
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i] ?? "";
    if (/[A-Za-z]/.test(token)) {
      cmd = token;
      continue;
    }
    const n = Number(token);
    const rel = cmd === cmd.toLowerCase();
    const up = cmd.toUpperCase();
    if (up === "H") x = rel ? x + n : n;
    else if (up === "V") y = rel ? y + n : n;
    else {
      const m = Number(tokens[++i]);
      [x, y] = rel ? [x + n, y + m] : [n, m];
    }
    xs.push(x);
    ys.push(y);
  }
  if (xs.length === 0) return null;
  return (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys));
}

/**
 * @param {string} attrs
 * @param {string} name
 */
const attr = (attrs, name) => new RegExp(`\\s${name}="([^"]*)"`).exec(attrs)?.[1];

/**
 * Area share of one shape; emblems and curves count as small.
 * @param {string} tag
 * @param {string} attrs
 */
function shapeShare(tag, attrs) {
  const width = Number(attr(attrs, "width") ?? Number.NaN);
  const height = Number(attr(attrs, "height") ?? Number.NaN);
  let area = tag === "rect" && width > 0 && height > 0 ? width * height : null;
  if (tag === "path") area = pathArea(attr(attrs, "d") ?? "");
  return area === null ? EMBLEM_AREA : Math.min(area / FULL_AREA, 1);
}

const SHAPES = new Set(["path", "rect", "circle", "ellipse", "polygon"]);

/**
 * Keeps the inherited fill of nested <g> elements.
 * @param {(string | undefined)[]} fills
 * @param {boolean} close
 * @param {boolean} selfClose
 * @param {string} attrs
 */
function trackGroupFill(fills, close, selfClose, attrs) {
  if (close) fills.pop();
  else if (!selfClose) fills.push(attr(attrs, "fill") ?? fills.at(-1));
}

/**
 * Colour bucket of a shape (own fill, else inherited, else black); null for fill="none".
 * @param {string} attrs
 * @param {string | undefined} inherited
 */
function shapeColour(attrs, inherited) {
  const fill = attr(attrs, "fill") ?? inherited ?? "black";
  return fill === "none" ? null : bucket(fill);
}

/**
 * Colour histogram (bucket → area share) of one flag SVG.
 * @param {string} svg
 * @returns {Map<string, number>}
 */
function histogram(svg) {
  /** @type {Map<string, number>} */
  const hist = new Map();
  /** @type {(string | undefined)[]} */
  const fills = [];
  for (const [, close, tag = "", attrs = "", selfClose] of svg.matchAll(
    /<(\/?)([a-zA-Z]+)([^>]*?)(\/?)>/g,
  )) {
    if (tag === "g") trackGroupFill(fills, Boolean(close), Boolean(selfClose), attrs);
    else if (!close && SHAPES.has(tag)) {
      const colour = shapeColour(attrs, fills.at(-1));
      if (colour) hist.set(colour, (hist.get(colour) ?? 0) + shapeShare(tag, attrs));
    }
  }
  const total = [...hist.values()].reduce((sum, value) => sum + value, 0) || 1;
  return new Map([...hist].map(([key, value]) => [key, value / total]));
}

/**
 * Histogram intersection, 1 = same colour mix.
 * @param {Map<string, number>} a
 * @param {Map<string, number>} b
 */
function colourScore(a, b) {
  let sum = 0;
  for (const [key, value] of a) sum += Math.min(value, b.get(key) ?? 0);
  return sum;
}

/** @returns {string[][]} */
function curatedGroups() {
  const data = parseJson(readFileSync(groupsFile, "utf8"));
  if (typeof data !== "object" || data === null || !("groups" in data)) throw new Error("groups?");
  const groups = data.groups;
  if (!Array.isArray(groups)) throw new Error("groups must be an array");
  return groups.map((group) => {
    if (!Array.isArray(group)) throw new Error("group must be an array");
    return group.map(String);
  });
}

const continentOf = continents();
const ids = [...continentOf.keys()].toSorted();
const groups = curatedGroups();
for (const id of groups.flat()) if (!continentOf.has(id)) throw new Error(`Unknown id ${id}`);
/** @type {Map<string, Map<string, number>>} */
const hist = new Map(
  ids.map((id) => [id, histogram(readFileSync(join(svgDir, `${id.toLowerCase()}.svg`), "utf8"))]),
);

/** @type {Record<string, string[]>} */
const result = {};
for (const id of ids) {
  /** @type {Map<string, number>} */
  const empty = new Map();
  const own = hist.get(id) ?? empty;
  const curated = groups.filter((group) => group.includes(id)).flat();
  const list = [...new Set(curated)].filter((other) => other !== id);
  const ranked = ids
    .filter((other) => other !== id && !list.includes(other))
    .map((other) => {
      const sameContinent = continentOf.get(other) === continentOf.get(id) ? 0.05 : 0;
      return { other, score: colourScore(own, hist.get(other) ?? empty) + sameContinent };
    })
    .filter(({ score }) => score >= MIN_COLOUR_SCORE)
    .toSorted((a, b) => b.score - a.score || a.other.localeCompare(b.other));
  for (const { other } of ranked) if (list.length < MAX_SIMILAR) list.push(other);
  result[id] = list;
}
writeFileSync(outFile, `${JSON.stringify(result, null, 2)}\n`);
const sample = ["NO", "TD", "ID", "IE", "DE", "BR"].map(
  (id) => `${id}: ${(result[id] ?? []).join(" ")}`,
);
console.log(`Wrote ${String(ids.length)} countries\n${sample.join("\n")}`);
