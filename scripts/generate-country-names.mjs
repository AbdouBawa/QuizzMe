// One-off generator: writes packages/geo-data/src/data/names/<locale>.json from Intl.DisplayNames
// (CLDR of the running Node) plus hand-fixed display labels. The tables are committed, so the
// server, Node and every browser show and accept exactly the same names (no CLDR drift).
// Usage: node scripts/generate-country-names.mjs
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dataDir = join(repoRoot, "packages", "geo-data", "src", "data");
const LOCALES = ["de", "en", "fr", "ar"];

/** Hand-fixed display labels (CLDR short forms like "Congo - Kinshasa" read badly in a quiz). */
/** @type {Record<string, Record<string, string>>} */
const OVERRIDES = {
  de: {
    CD: "Demokratische Republik Kongo",
    CG: "Republik Kongo",
    PS: "Palästina",
    VA: "Vatikanstadt",
  },
  en: {
    AG: "Antigua and Barbuda",
    BA: "Bosnia and Herzegovina",
    CD: "DR Congo",
    CG: "Republic of the Congo",
    KN: "Saint Kitts and Nevis",
    LC: "Saint Lucia",
    MM: "Myanmar",
    PS: "Palestine",
    ST: "São Tomé and Príncipe",
    TT: "Trinidad and Tobago",
    VC: "Saint Vincent and the Grenadines",
  },
  fr: {
    CD: "République démocratique du Congo",
    CG: "République du Congo",
    MM: "Myanmar",
    PS: "Palestine",
  },
  ar: {
    CD: "جمهورية الكونغو الديمقراطية",
    CG: "جمهورية الكونغو",
    DK: "الدنمارك",
    HU: "المجر",
    MM: "ميانمار",
    PS: "فلسطين",
    SA: "السعودية",
    AE: "الإمارات",
    TL: "تيمور الشرقية",
  },
};

/**
 * @param {unknown} row
 * @returns {row is { id: string }}
 */
const isIdRow = (row) =>
  typeof row === "object" && row !== null && "id" in row && typeof row.id === "string";

/**
 * @param {string} text
 * @returns {unknown}
 */
const parseJson = (text) => JSON.parse(text);

/** @returns {string[]} */
function countryIds() {
  const dir = join(dataDir, "countries");
  return readdirSync(dir)
    .filter((file) => file.endsWith(".json"))
    .flatMap((file) => {
      const rows = parseJson(readFileSync(join(dir, file), "utf8"));
      if (!Array.isArray(rows) || !rows.every(isIdRow)) throw new Error(`Bad rows in ${file}`);
      return rows.map((row) => row.id);
    })
    .toSorted();
}

const ids = countryIds();
mkdirSync(join(dataDir, "names"), { recursive: true });
for (const locale of LOCALES) {
  const display = new Intl.DisplayNames([locale], { type: "region", fallback: "none" });
  /** @type {Record<string, string>} */
  const table = {};
  for (const id of ids) {
    const name = OVERRIDES[locale]?.[id] ?? display.of(id);
    if (!name) throw new Error(`No ${locale} name for ${id}`);
    table[id] = name;
  }
  writeFileSync(join(dataDir, "names", `${locale}.json`), `${JSON.stringify(table, null, 2)}\n`);
}
console.log(`Wrote ${String(ids.length)} names for ${LOCALES.join(", ")}`);
