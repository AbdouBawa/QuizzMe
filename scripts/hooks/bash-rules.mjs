// PreToolUse rules for the Bash tool. Each rule returns a reason (string) or null.
import {
  SHELLS,
  VALUE_SHORT,
  commandStart,
  feedsShell,
  gitSubcommand,
  textWords,
} from "./shell-command.mjs";
import { splitSegments, stripHeredocs } from "./shell-parse.mjs";
import { protectedWrite } from "./write-targets.mjs";

/** `--no-verify` and every abbreviation git accepts (`--no-ve`, `--no-veri`, ...). */
const NO_VERIFY = /--no-ve(r(i(fy?)?)?)?(?![\w-])/;
const HUSKY_OFF = /\bHUSKY\s*=\s*0?(?=[\s;&|)]|$)/;
const NPM_ENV = /npm_config_(force|legacy)/i;
const COMMIT_VALUE_LONG =
  /^--(message|file|author|date|reuse-message|reedit-message|fixup|squash|template|cleanup|trailer)$/;
const CONFIG_READ = new Set(["--get", "--get-all", "--get-regexp", "get", "--list", "-l"]);

/**
 * Checks on the full text of every word that is not plain text (messages and search patterns are
 * skipped). They also see code inside quoted strings, e.g. `node -e "..."`.
 * @param {string} text Words of one segment, quotes and backslashes removed.
 * @returns {string | null}
 */
function textChecks(text) {
  if (NO_VERIFY.test(text))
    return "`--no-verify` (auch abgekürzt) ist verboten: Hooks dürfen nie übersprungen werden.";
  if (HUSKY_OFF.test(text)) return "`HUSKY=0` ist verboten: Git-Hooks bleiben immer an.";
  if (NPM_ENV.test(text))
    return "`npm_config_force` und `npm_config_legacy_peer_deps` sind verboten: Abhängigkeitskonflikte richtig lösen.";
  return null;
}

/**
 * `core.hooksPath` may be read (`git config core.hooksPath`, `--get`) but never set or unset.
 * @param {string[]} words All words of the segment.
 * @param {string[]} cmd Words starting at the command word.
 * @param {Set<number>} text Indices of text words.
 * @returns {string | null}
 */
function hooksPathChange(words, cmd, text) {
  const at = words.findIndex((w, i) => !text.has(i) && /core\.hookspath/i.test(w));
  if (at < 0) return null;
  const reason = "`core.hooksPath` darf nicht geändert werden (husky nutzt es für die Git-Hooks).";
  const sub = gitSubcommand(cmd);
  if (sub?.name !== "config" || (words[at] ?? "").includes("=")) return reason;
  if (cmd.some((w) => CONFIG_READ.has(w))) return null;
  const value = words[at + 1] !== undefined;
  return value || cmd.some((w) => /^(--)?(unset|replace-all|add|set|edit|-e)/.test(w))
    ? reason
    : null;
}

/**
 * `git commit -n` in any short-option cluster (`-nm`, `-an`), but not inside option values.
 * @param {string[]} cmd
 * @returns {string | null}
 */
function gitCommitNoVerify(cmd) {
  const sub = gitSubcommand(cmd);
  if (sub?.name !== "commit") return null;
  for (let i = sub.at + 1; i < cmd.length; i++) {
    const word = cmd[i] ?? "";
    if (word === "--") break;
    if (COMMIT_VALUE_LONG.test(word)) i++;
    if (!/^-[a-zA-Z]/.test(word)) continue;
    for (const ch of word.slice(1)) {
      if (ch === "n")
        return "`git commit -n` ist verboten (überspringt die Hooks, wie `--no-verify`).";
      if (VALUE_SHORT.includes(ch)) {
        if (word.endsWith(ch)) i++;
        break;
      }
    }
  }
  return null;
}

/**
 * @param {string[]} cmd
 * @returns {string | null}
 */
function gitPushForce(cmd) {
  if (gitSubcommand(cmd)?.name !== "push") return null;
  const forced = cmd.some(
    (w) => w.startsWith("--for") || /^-[a-zA-Z]*f[a-zA-Z]*$/.test(w) || /^\+\S/.test(w),
  );
  return forced ? "Force-Push ist verboten." : null;
}

/**
 * @param {string[]} cmd
 * @returns {string | null}
 */
function npmFlags(cmd) {
  if (cmd[0] !== "npm" && cmd[0] !== "npx") return null;
  if (cmd.some((w) => w.startsWith("--leg")))
    return "`--legacy-peer-deps` ist verboten: Abhängigkeitskonflikte richtig lösen.";
  const sub = cmd.slice(1).find((w) => !w.startsWith("-")) ?? "";
  const setting = sub === "set" || (/^(config|c)$/.test(sub) && cmd.includes("set"));
  if (setting && cmd.some((w) => /^(--?)?(force|legacy)/.test(w)))
    return "`npm config set force` oder `legacy-peer-deps` ist verboten.";
  const force = cmd.some((w) => w.startsWith("--forc") || w === "-f");
  return force && cmd[0] === "npm" && sub !== "cache" ? "`--force` bei npm ist verboten." : null;
}

/**
 * @param {import("./shell-parse.mjs").Segment} segment
 * @param {boolean} shellInput The command line runs text as shell code (`echo "..." | sh`).
 * @returns {string | null}
 */
function checkSegment(segment, shellInput) {
  const { words } = segment;
  const text = textWords(words, segment.redirects.length, shellInput);
  const cmd = words.slice(commandStart(words));
  const checked = words.filter((_w, i) => !text.has(i)).join(" ");
  return (
    textChecks(checked.replace(/["'\\]/g, "")) ??
    hooksPathChange(words, cmd, text) ??
    gitCommitNoVerify(cmd) ??
    gitPushForce(cmd) ??
    npmFlags(cmd) ??
    protectedWrite(segment)
  );
}

/**
 * @param {string} command
 * @param {number} depth
 * @returns {string | null}
 */
function checkSegments(command, depth) {
  const segments = splitSegments(command);
  const shellInput = feedsShell(segments.map((segment) => segment.words));
  for (const segment of segments) {
    const reason = checkSegment(segment, shellInput);
    if (reason !== null) return reason;
    const start = commandStart(segment.words);
    const head = segment.words[start] ?? "";
    // `echo git commit -n | sh`: the printed words are a command line of their own.
    const printed = shellInput && /^(echo|printf)$/.test(head);
    const inners = printed ? [segment.words.slice(start + 1).join(" ")] : [];
    if (depth < 3 && (shellInput || SHELLS.has(head))) {
      for (const inner of [...inners, ...segment.quoted]) {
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
  return checkSegments(stripHeredocs(command), 0);
}
