// Which files a shell command writes, moves, deletes or restores (for the Bash guard).
import { PROTECTED_MENTION, isProtectedTarget } from "./protected-paths.mjs";
import { commandStart, gitSubcommand } from "./shell-command.mjs";

/** Every non-option argument is a target. */
const ALL_ARGS = /^(rm|rmdir|unlink|mv|tee|truncate|ln|chmod|chown|chgrp|shred|install)$/;
/** Only the last argument is a target. */
const LAST_ARG = /^(cp|rsync|scp)$/;
/** git subcommands that change files in the working tree. */
const GIT_WRITES = new Set(["rm", "mv", "restore", "checkout"]);
const INTERPRETERS = /^(node|nodejs|bun|deno|python3?|perl|ruby|php)$/;
const WRITE_API =
  /write|append|unlink|\brm|rename|copyFile|truncate|chmod|symlink|remove|shutil|open\([^)]*,\s*['"][wax+]/i;

/** @param {string[]} words */
const args = (words) => words.slice(1).filter((w) => !w.startsWith("-"));

/**
 * @param {string[]} cmd Words starting at the command word.
 * @returns {string[]}
 */
function gitTargets(cmd) {
  const sub = gitSubcommand(cmd);
  if (sub === null || !GIT_WRITES.has(sub.name)) return [];
  const rest = cmd.slice(sub.at);
  const stagedOnly =
    sub.name === "restore" &&
    rest.some((w) => w === "--staged" || w === "-S") &&
    !rest.some((w) => w === "--worktree" || w === "-W");
  return stagedOnly ? [] : args(rest);
}

/**
 * @param {string[]} cmd Words starting at the command word.
 * @returns {string[]}
 */
function commandTargets(cmd) {
  const head = cmd[0] ?? "";
  const inPlace =
    /^(sed|perl)$/.test(head) && cmd.some((w) => /^-[a-zA-Z]*i/.test(w) || w === "--in-place");
  if (inPlace || ALL_ARGS.test(head)) return args(cmd);
  if (LAST_ARG.test(head)) return [args(cmd).at(-1) ?? ""];
  if (head === "dd") return cmd.filter((w) => w.startsWith("of=")).map((w) => w.slice(3));
  return gitTargets(cmd);
}

/**
 * Inline scripts (`node -e "..."`, `python -c "..."`) that name a protected file and write files.
 * @param {string[]} cmd
 * @returns {string | null} The script text, or null.
 */
function inlineScriptWrite(cmd) {
  if (!INTERPRETERS.test(cmd[0] ?? "")) return null;
  return args(cmd).find((w) => PROTECTED_MENTION.test(w) && WRITE_API.test(w)) ?? null;
}

/**
 * @param {import("./shell-parse.mjs").Segment} segment
 * @returns {string | null} Reason to block, or null.
 */
export function protectedWrite(segment) {
  const cmd = segment.words.slice(commandStart(segment.words));
  const hit = [...segment.redirects, ...commandTargets(cmd)].find(isProtectedTarget);
  if (hit !== undefined) {
    return `Schreiben, Löschen, Verschieben oder Zurücksetzen von \`${hit}\` per Shell ist verboten (Lint-, TS-, Hook-Konfiguration nicht lockern). Datei mit Edit bearbeiten und nur verschärfen, oder den Nutzer fragen.`;
  }
  return inlineScriptWrite(cmd) === null
    ? null
    : "Skripte (`node -e`, `python -c` …), die geschützte Konfigurationsdateien schreiben, sind verboten. Datei mit Edit bearbeiten und nur verschärfen.";
}
