// Helpers for the lint-config tests: lint sample code as if it lived at a real path of the repo.
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { ESLint, type Linter } from "eslint";

export const repoRoot = resolve(import.meta.dirname, "../../..");

const eslint = new ESLint({ cwd: repoRoot });

/** Path relative to the repo root -> absolute path. */
export const at = (path: string): string => join(repoRoot, path);

/**
 * Lints `code` as the content of the (existing) file `path`, using the real repo config.
 * The TypeScript project service keeps the last text it saw for a file, so the real content is
 * linted again afterwards; otherwise later tests would see the sample code (e.g. a missing export).
 */
export async function lintAs(path: string, code: string): Promise<Linter.LintMessage[]> {
  try {
    const [result] = await eslint.lintText(code, { filePath: at(path) });
    if (!result) throw new Error(`no lint result for ${path}`);
    return result.messages;
  } finally {
    await eslint.lintText(readFileSync(at(path), "utf8"), { filePath: at(path) });
  }
}

/** Rule ids of all errors (severity 2) and warnings (severity 1) in `messages`. */
export const ruleIds = (messages: Linter.LintMessage[]): (string | null)[] =>
  messages.map((message) => message.ruleId);

/** The final, merged config ESLint uses for `path`. */
export async function configFor(path: string): Promise<Linter.Config> {
  const config: unknown = await eslint.calculateConfigForFile(at(path));
  return config as Linter.Config;
}

/** Numeric severity (0 off, 1 warn, 2 error) of a rule entry such as "error" or ["warn", {...}]. */
export function levelOf(entry: unknown): number {
  const level: unknown = Array.isArray(entry) ? (entry as unknown[])[0] : entry;
  if (level === "error" || level === 2) return 2;
  if (level === "warn" || level === 1) return 1;
  return 0;
}

/** Numeric severity of `rule` in a merged config. */
export const severity = (config: Linter.Config, rule: string): number =>
  levelOf(config.rules?.[rule]);
