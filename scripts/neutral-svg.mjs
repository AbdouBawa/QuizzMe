// Removes everything from a flag SVG that names the country (ADR-0015). flag-icons writes the
// country code into element ids (id="flag-icons-sz", id="sz-a") and some texts into aria-label.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ID = /(\sid=")([^"]*)(")/g;
// Only real references: href="#x" and url(#x). Colors like fill="#fff" stay as they are.
const REFERENCE = /(\bhref="#|\burl\(#)([^")]*)/g;
const SPOKEN_LABEL = /\saria-label="[^"]*"/g;

/**
 * The same picture with ids a0, a1, ... in document order, and no labels.
 * @param {string} svg
 * @returns {string}
 */
export function neutralSvg(svg) {
  /** @type {Map<string, string>} */
  const names = new Map();
  for (const [, , id = ""] of svg.matchAll(ID)) {
    if (!names.has(id)) names.set(id, `a${String(names.size)}`);
  }
  /** @param {string} id */
  const nameOf = (id) => {
    const name = names.get(id);
    if (name === undefined) throw new Error(`SVG refers to an unknown id: ${id}`);
    return name;
  };
  return svg
    .replaceAll(SPOKEN_LABEL, "")
    .replaceAll(
      ID,
      (_, /** @type {string} */ before, /** @type {string} */ id, /** @type {string} */ after) =>
        `${before}${nameOf(id)}${after}`,
    )
    .replaceAll(
      REFERENCE,
      (_, /** @type {string} */ before, /** @type {string} */ id) => `${before}${nameOf(id)}`,
    );
}

/**
 * Writes <outDir>/<asset>.svg for every [country code, asset id].
 * @param {Iterable<readonly [string, string]>} entries
 * @param {string} flagsDir
 * @param {string} outDir
 */
export function writeNeutralFlags(entries, flagsDir, outDir) {
  mkdirSync(outDir, { recursive: true });
  for (const [code, asset] of entries) {
    const svg = readFileSync(join(flagsDir, `${code.toLowerCase()}.svg`), "utf8");
    writeFileSync(join(outDir, `${asset}.svg`), neutralSvg(svg));
  }
}
