// Stop hook: all tests must pass and PROGRESS.md must be updated when code changed.
import { spawnSync } from "node:child_process";

const HELPER_NOTE =
  "Falls gerade ein Helfer-Agent an einem Ticket arbeitet, nichts reparieren, sondern den Zug einfach erneut beenden.";
const TEST_TIMEOUT_MS = 280_000;
const TAIL_LINES = 40;
const CODE_PATH = /^(apps|packages|scripts|\.claude|\.husky)\/|^[^/]+\.(m?[jt]s|json)$/;

/**
 * @typedef {object} StopDeps
 * @property {() => string[]} changedFiles Paths from `git status --porcelain`.
 * @property {() => { ok: boolean, output: string }} runTests
 */

/**
 * @param {{ stop_hook_active?: boolean }} input
 * @param {StopDeps} deps
 * @returns {string | null} Reason to keep Claude working, or null to let it stop.
 */
export function evaluateStop(input, deps) {
  if (input.stop_hook_active === true) return null;
  const changed = deps.changedFiles();
  if (changed.length === 0) return null;
  const tests = deps.runTests();
  if (!tests.ok) return `Die Tests sind fehlgeschlagen. ${HELPER_NOTE}\n${tests.output}`;
  const codeChanged = changed.some((file) => CODE_PATH.test(file));
  if (codeChanged && !changed.includes("docs/PROGRESS.md")) {
    return `Code wurde geändert, aber docs/PROGRESS.md nicht. Bitte den Stand dort nachtragen. ${HELPER_NOTE}`;
  }
  return null;
}

/** @param {string} cwd @returns {StopDeps} */
export function realDeps(cwd) {
  return {
    changedFiles() {
      const run = spawnSync("git", ["status", "--porcelain"], { cwd, encoding: "utf8" });
      if (run.status !== 0) return [];
      return run.stdout
        .split("\n")
        .filter(Boolean)
        .map((line) => line.slice(3).replace(/^"|"$/g, "").split(" -> ").pop() ?? "");
    },
    runTests() {
      const run = spawnSync("npm", ["test", "--silent"], {
        cwd,
        encoding: "utf8",
        timeout: TEST_TIMEOUT_MS,
      });
      const out = `${run.stdout}${run.stderr}`.trim().split("\n").slice(-TAIL_LINES).join("\n");
      return { ok: run.status === 0, output: run.error ? `${run.error.message}\n${out}` : out };
    },
  };
}
