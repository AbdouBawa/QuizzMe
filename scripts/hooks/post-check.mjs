// PostToolUse: lint (and type check) the file that was just changed. Errors go back to Claude.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { basename, join, relative, sep } from "node:path";

const CODE = /\.(m?[jt]sx?|cjs|cts)$/;
const TYPED = /\.(m?tsx?|cts)$/;
const SKIP =
  /(^|\/)(node_modules|\.next|_generated|\.local|\.convex)\/|^docs\/prototype\/|(^|\/)next-env\.d\.ts$|fixtures\//;
const MAX_LINES = 60;
/** JSON files that may contain comments (TypeScript, VS Code). */
const JSONC = /(^|\/)(tsconfig[\w.-]*|jsconfig[\w.-]*)\.json$|(^|\/)\.vscode\//;

/**
 * Commands to run for one changed file.
 * @param {string} rel Path relative to the project, with forward slashes.
 * @returns {string[][]} Each entry is [command, ...args], run from the project root.
 */
export function commandsFor(rel) {
  if (SKIP.test(rel)) return [];
  if (rel.endsWith(".md")) return [["node_modules/.bin/markdownlint-cli2", rel]];
  if (!CODE.test(rel)) return [];
  const commands = [
    ["node_modules/.bin/oxlint", "--deny-warnings", rel],
    ["node_modules/.bin/eslint", "--max-warnings", "0", "--no-warn-ignored", rel],
  ];
  if (TYPED.test(rel)) commands.push([process.execPath, "scripts/typecheck.mjs"]);
  return commands;
}

/**
 * Strict JSON files must parse. tsconfig files and *.jsonc may hold comments (JSONC): skipped.
 * @param {string} rel Path relative to the project, with forward slashes.
 * @param {string} text File content.
 * @returns {string | null} Error for Claude, or null.
 */
export function jsonError(rel, text) {
  if (!rel.endsWith(".json") || SKIP.test(rel) || JSONC.test(rel)) return null;
  try {
    JSON.parse(text);
    return null;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return `Prüfung für ${rel} fehlgeschlagen (JSON). Die Datei ist kein gültiges JSON:\n${message}`;
  }
}

/**
 * @param {string} absPath
 * @param {string} projectDir
 * @returns {string | null} Error output for Claude, or null when everything is fine.
 */
export function postCheck(absPath, projectDir) {
  const rel = relative(projectDir, absPath).split(sep).join("/");
  if (rel.startsWith("..") || !existsSync(absPath)) return null;
  const json = jsonError(rel, readFileSync(absPath, "utf8"));
  if (json !== null) return json;
  const commands = commandsFor(rel);
  if (commands.length === 0) return null;
  if (!existsSync(join(projectDir, "apps/web/.next/types/root-params.d.ts"))) {
    spawnSync("npm", ["run", "typegen"], { cwd: projectDir, encoding: "utf8" });
  }
  for (const [cmd = "", ...args] of commands) {
    const run = spawnSync(cmd, args, { cwd: projectDir, encoding: "utf8", timeout: 90_000 });
    if (run.status !== 0) {
      const out = `${run.stdout}${run.stderr}`.trim().split("\n").slice(0, MAX_LINES).join("\n");
      return `Prüfung für ${rel} fehlgeschlagen (${basename(cmd)}). Bitte beheben, nicht abschalten:\n${out}`;
    }
  }
  return null;
}
