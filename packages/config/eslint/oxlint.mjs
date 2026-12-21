// oxlint runs first (npm run lint:fast, also inside npm run lint). eslint-plugin-oxlint switches
// off the ESLint rules that oxlint already checks, so they do not run twice.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import oxlint from "eslint-plugin-oxlint";

/**
 * @param {string} text
 * @returns {unknown}
 */
const parseJson = (text) => JSON.parse(text);

/** @param {string} rootDir */
export function oxlintConfigPath(rootDir) {
  return join(rootDir, ".oxlintrc.json");
}

/**
 * One ignore list for both linters: ESLint reads the ignorePatterns of .oxlintrc.json.
 * @param {string} rootDir
 * @returns {string[]}
 */
export function sharedIgnores(rootDir) {
  const config = /** @type {{ ignorePatterns?: string[] }} */ (
    parseJson(readFileSync(oxlintConfigPath(rootDir), "utf8"))
  );
  return config.ignorePatterns ?? [];
}

/** @param {string} rootDir */
export function oxlintConfigs(rootDir) {
  return oxlint.buildFromOxlintConfigFile(oxlintConfigPath(rootDir));
}
