// Entry point for the Claude Code hooks (see docs/AI-SETUP.md). Usage: node guard.mjs pre|post|stop
// Reads the hook JSON from stdin. Exit 2 + stderr = block / report to Claude. A broken guard never blocks (exit 0).
import { readFileSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { checkBash } from "./bash-rules.mjs";
import { checkContent } from "./content-rules.mjs";
import { postCheck } from "./post-check.mjs";
import { changeOf, checkProtectedChange } from "./protected-rules.mjs";
import { evaluateStop, realDeps } from "./stop-check.mjs";

const projectDir = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const BLOCK = 2;

/**
 * @typedef {object} HookInput
 * @property {string} [tool_name]
 * @property {Record<string, unknown>} [tool_input]
 * @property {boolean} [stop_hook_active]
 */

/** @param {string} reason @param {string} [prefix] */
function block(reason, prefix = "GESPERRT: ") {
  process.stderr.write(`${prefix}${reason}\n`);
  process.exit(BLOCK);
}

/** @param {unknown} value */
const str = (value) => (typeof value === "string" ? value : "");

/**
 * Text that a tool call adds to a file (Write, Edit, MultiEdit, NotebookEdit).
 * @param {Record<string, unknown>} input
 */
function addedTexts(input) {
  const edits = Array.isArray(input.edits)
    ? /** @type {Record<string, unknown>[]} */ (input.edits)
    : [];
  return [
    str(input.content),
    str(input.new_string),
    str(input.new_source),
    ...edits.map((edit) => str(edit.new_string)),
  ].filter(Boolean);
}

/**
 * @param {string} path
 * @returns {string} The file content, or "" when it does not exist yet.
 */
function currentText(path) {
  try {
    return readFileSync(path, "utf8");
  } catch {
    return "";
  }
}

/** @param {HookInput} input */
function pre(input) {
  const tool = input.tool_name ?? "";
  const args = input.tool_input ?? {};
  if (tool === "Bash") {
    const reason = checkBash(str(args.command));
    if (reason !== null) block(reason);
    return;
  }
  preFile(args);
}

/**
 * Edit, Write, MultiEdit, NotebookEdit: protected config must not be loosened, code must not
 * switch off linting.
 * @param {Record<string, unknown>} args
 */
function preFile(args) {
  const target = str(args.file_path) || str(args.notebook_path);
  if (target === "") return;
  const abs = isAbsolute(target) ? target : join(projectDir, target);
  const rel = relative(projectDir, abs).split(sep).join("/");
  if (!rel.startsWith("..") && !isAbsolute(rel)) {
    const { before, after } = changeOf(args, currentText(abs));
    const reason = checkProtectedChange(rel, before, after);
    if (reason !== null) block(reason);
  }
  for (const text of addedTexts(args)) {
    const reason = checkContent(abs, text, projectDir);
    if (reason !== null) block(reason);
  }
}

/** @param {HookInput} input */
function post(input) {
  const args = input.tool_input ?? {};
  const target = str(args.file_path) || str(args.notebook_path);
  if (target === "") return;
  const report = postCheck(isAbsolute(target) ? target : join(projectDir, target), projectDir);
  if (report !== null) block(report, "");
}

/** @param {HookInput} input */
function stop(input) {
  const reason = evaluateStop(input, realDeps(projectDir));
  if (reason !== null) block(reason, "");
}

/**
 * @param {string} text
 * @returns {unknown}
 */
const parseInput = (text) => JSON.parse(text);

/** @type {Record<string, (input: HookInput) => void>} */
const handlers = { pre, post, stop };
const handler = handlers[process.argv[2] ?? ""];
try {
  handler?.(/** @type {HookInput} */ (parseInput(readFileSync(0, "utf8"))));
} catch (error) {
  process.stderr.write(
    `guard: ${error instanceof Error ? error.message : String(error)} (nicht blockiert)\n`,
  );
}
