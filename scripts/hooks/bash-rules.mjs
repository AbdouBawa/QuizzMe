// PreToolUse rules for the Bash tool. Each rule returns a reason (string) or null.
import { splitSegments, stripHeredocs, tokens } from "./shell-parse.mjs";

const WRAPPERS = new Set(["bash", "sh", "zsh", "eval", "sudo", "env", "xargs", "time", "nohup"]);
const INSTALL_VERBS = /(^|\s)(install|i|ci|add|update|up|upgrade)(\s|$)/;
/** Files whose change would loosen linting, type checking, hooks or the guard itself. */
const PROTECTED =
  /(^|\/)(eslint\.config\.[cm]?[jt]s|tsconfig[\w.-]*\.json|\.oxlintrc[\w.]*|\.markdownlint[\w.-]*)$|packages\/config\/eslint\/|(^|\/)\.husky\/|\.claude\/settings|scripts\/hooks\//;

/**
 * Checks that must see the whole text, quoted parts included (nesting like `bash -c "..."`).
 * @param {string} text
 * @returns {string | null}
 */
function rawChecks(text) {
  if (text.includes("--no-verify"))
    return "`--no-verify` ist verboten: Hooks dürfen nie übersprungen werden.";
  if (/\bHUSKY\s*=\s*["']?0?["']?(?=\s|;|&|$)/.test(text))
    return "`HUSKY=0` ist verboten: Git-Hooks bleiben immer an.";
  if (/core\.hooksPath/i.test(text) && !/--get\b|--list\b|\s-l\b/.test(text))
    return "`core.hooksPath` darf nicht geändert werden (husky nutzt es für die Git-Hooks).";
  return null;
}

/**
 * @param {string[]} words
 * @returns {string | null}
 */
function gitCommitNoVerify(words) {
  const at = words.indexOf("commit");
  if (words[0] !== "git" || at < 0) return null;
  const short = words.slice(at + 1).filter((w) => /^-[a-zA-Z]+$/.test(w));
  return short.some((w) => w.includes("n"))
    ? "`git commit -n` ist verboten (überspringt die Hooks, wie `--no-verify`)."
    : null;
}

/**
 * @param {string[]} words
 * @param {string} text
 * @returns {string | null}
 */
function gitPushForce(words, text) {
  if (words[0] !== "git" || !words.includes("push")) return null;
  const forced = words.some(
    (w) => w.startsWith("--force") || /^-[a-zA-Z]*f[a-zA-Z]*$/.test(w) || /^\+\S/.test(w),
  );
  return forced || /\s\+\S/.test(text) ? "Force-Push ist verboten." : null;
}

/**
 * @param {string[]} words
 * @param {string} text
 * @returns {string | null}
 */
function npmFlags(words, text) {
  if (!words.includes("npm")) return null;
  if (words.includes("--legacy-peer-deps"))
    return "`--legacy-peer-deps` ist verboten: Abhängigkeitskonflikte richtig lösen.";
  const force = words.includes("--force") || words.includes("-f");
  return force && INSTALL_VERBS.test(text) ? "`--force` bei npm install ist verboten." : null;
}

/**
 * Write targets of a segment: redirects (`> file`, `>> file`) and arguments of write commands.
 * @param {string} text
 * @returns {string[]}
 */
function writeTargets(text) {
  /** @type {string[]} */
  const targets = [];
  for (const m of text.matchAll(/(?:^|[^<>&])\d*>>?\s*([^\s<>&|;]+)/g)) targets.push(m[1] ?? "");
  const words = tokens(text);
  const head = words[0] ?? "";
  const args = words.slice(1).filter((w) => !w.startsWith("-"));
  const inPlace = /^(sed|perl)$/.test(head) && words.some((w) => /^-[a-zA-Z]*i/.test(w));
  if (inPlace || /^(tee|mv|rm|truncate|ln)$/.test(head)) targets.push(...args);
  if (head === "cp") targets.push(args.at(-1) ?? "");
  return targets;
}

/**
 * @param {string} text
 * @returns {string | null}
 */
function configWrite(text) {
  const hit = writeTargets(text).find((t) => t !== "/dev/null" && PROTECTED.test(t));
  return hit === undefined
    ? null
    : `Schreiben in \`${hit}\` per Shell ist verboten (Lint-, TS-, Hook-Konfiguration nicht lockern). Datei mit Edit bearbeiten und nur verschärfen.`;
}

/**
 * @param {import("./shell-parse.mjs").Segment} segment
 * @returns {string | null}
 */
function checkSegment(segment) {
  const words = tokens(segment.text);
  return (
    gitCommitNoVerify(words) ??
    gitPushForce(words, segment.text) ??
    npmFlags(words, segment.text) ??
    configWrite(segment.text)
  );
}

/**
 * @param {string} command
 * @param {number} depth
 * @returns {string | null}
 */
function checkSegments(command, depth) {
  for (const segment of splitSegments(command)) {
    const reason = checkSegment(segment);
    if (reason !== null) return reason;
    const head = tokens(segment.text)[0] ?? "";
    if (depth < 3 && WRAPPERS.has(head)) {
      for (const inner of segment.quoted) {
        const nested = checkSegments(inner, depth + 1);
        if (nested !== null) return nested;
      }
    }
  }
  return null;
}

/**
 * @param {string} command Bash command line.
 * @returns {string | null} Reason to block, or null.
 */
export function checkBash(command) {
  const stripped = stripHeredocs(command);
  return rawChecks(stripped) ?? checkSegments(stripped, 0);
}
