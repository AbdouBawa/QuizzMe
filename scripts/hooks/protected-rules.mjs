// Edit/Write on protected config files: changes that only tighten pass, loosening is blocked.
// The rules compare the file before and after the change, so values already in the file
// (e.g. the one "off" in base.mjs) do not block unrelated edits.
import { settingsChange } from "./settings-rules.mjs";

// Case-insensitive: macOS file systems treat `.Husky/` and `.husky/` as the same folder.
const LINT =
  /(^|\/)eslint\.config\.[cm]?[jt]s$|^packages\/config\/eslint\/|(^|\/)\.oxlintrc[\w.]*$|(^|\/)\.markdownlint[\w.-]*$/i;
const MARKDOWNLINT = /(^|\/)\.markdownlint[\w.-]*$/i;
const TSCONFIG = /(^|\/)tsconfig[\w.-]*\.json$/i;
const HUSKY = /^\.husky\//i;
const HOOKS = /^scripts\/hooks\/[^/]+$/i;
const SETTINGS = /^\.claude\/settings(\.local)?\.json$/i;
const NPMRC = /(^|\/)\.npmrc$/i;
const STRICT_OPTION =
  "(strict\\w*|no(?!Emit\\b)[A-Z]\\w*|exactOptionalPropertyTypes|verbatimModuleSyntax|isolatedModules|forceConsistentCasingInFileNames|alwaysStrict|useUnknownInCatchVariables)";
const ASK = "Lockern nur nach Rückfrage beim Nutzer.";

/**
 * @typedef {object} CountRule
 * @property {RegExp} file Paths (relative to the project) the rule applies to.
 * @property {RegExp} pattern Global pattern that is counted before and after the change.
 * @property {"rise" | "fall"} block Block when the count rises (new loosening) or falls (removed guard).
 * @property {string} reason
 */

/** @type {CountRule[]} */
const COUNT_RULES = [
  {
    file: LINT,
    pattern: /["'](off|warn|allow)["']/g,
    block: "rise",
    reason: "Regeln auf `off`, `warn` oder `allow` zu stellen ist verboten.",
  },
  {
    file: LINT,
    pattern: /(["'][\w@/.-]+["']|\b[A-Za-z_]\w*)\s*:\s*\[?\s*[01](?![\w.])/g,
    block: "rise",
    reason: "Regel-Stufe 0 oder 1 (aus oder Warnung) ist verboten.",
  },
  {
    file: LINT,
    pattern: /["'](error|deny)["']/g,
    block: "fall",
    reason: "Regeln zu entfernen oder herabzustufen ist verboten.",
  },
  {
    file: LINT,
    pattern: /reportUnusedDisableDirectives["']?\s*:\s*(false|0|1|["'](off|warn)["'])/g,
    block: "rise",
    reason: "`reportUnusedDisableDirectives` muss `error` bleiben.",
  },
  {
    file: LINT,
    pattern: /noInlineConfig["']?\s*:\s*false/g,
    block: "rise",
    reason: "`noInlineConfig` muss `true` bleiben.",
  },
  {
    file: LINT,
    pattern: /\b(ignores|ignorePatterns|globalIgnores)\b|["']\*{1,2}(\/\*{1,2})?["']/g,
    block: "rise",
    reason: "Neue Ignore-Listen oder Muster für alle Dateien sind verboten.",
  },
  {
    file: MARKDOWNLINT,
    pattern: /["']?[\w-]+["']?\s*:\s*false/g,
    block: "rise",
    reason: "Markdown-Regeln abzuschalten ist verboten.",
  },
  {
    file: TSCONFIG,
    pattern: new RegExp(`["']?${STRICT_OPTION}["']?\\s*:\\s*false`, "g"),
    block: "rise",
    reason: "Strenge TypeScript-Optionen dürfen nicht auf `false` gesetzt werden.",
  },
  {
    file: TSCONFIG,
    pattern: new RegExp(`["']?${STRICT_OPTION}["']?\\s*:\\s*true`, "g"),
    block: "fall",
    reason: "Strenge TypeScript-Optionen dürfen nicht entfernt werden.",
  },
  {
    file: TSCONFIG,
    pattern:
      /["']?(skipLibCheck|skipDefaultLibCheck|allowUnreachableCode|allowUnusedLabels|suppress\w+)["']?\s*:\s*true/g,
    block: "rise",
    reason: "`skipLibCheck`, `allowUnreachableCode` u. ä. dürfen nicht neu eingeschaltet werden.",
  },
  {
    file: TSCONFIG,
    pattern: /["']extends["']/g,
    block: "fall",
    reason: "`extends` (die gemeinsame strenge Basis) darf nicht entfernt werden.",
  },
  {
    file: HUSKY,
    pattern: /\bexit\b|\|\|\s*(true|:)(?![\w-])|\b(if|while|until)\s+(false|true|!)|\bHUSKY\b/g,
    block: "rise",
    reason: "Git-Hooks dürfen nicht vorzeitig beendet oder umgangen werden (`exit`, `|| true`).",
  },
  {
    file: HOOKS,
    pattern: /process\.exit\s*\(\s*(0\s*)?\)|process\.exitCode\s*=\s*0/g,
    block: "rise",
    reason: "Der Guard darf nicht vorzeitig mit Erfolg enden (`process.exit(0)`).",
  },
  {
    file: NPMRC,
    pattern: /^\s*(legacy-peer-deps|force|ignore-scripts|strict-peer-deps)\s*=/gim,
    block: "rise",
    reason: "`.npmrc` darf keine Abhängigkeitsprüfungen abschalten (`legacy-peer-deps`, `force`).",
  },
];

/**
 * Number of entries in all ignore lists (`ignores: [...]`, `"ignorePatterns": [...]`).
 * @param {string} text
 */
function ignoreEntries(text) {
  let total = 0;
  for (const m of text.matchAll(/\b(ignores|ignorePatterns)["']?\s*:\s*\[([^\]]*)\]/g)) {
    total += (m[2] ?? "").split(",").filter((item) => item.trim() !== "").length;
  }
  return total;
}

/**
 * Non-comment `npm`/`npx` lines of a git hook.
 * @param {string} text
 */
const npmLines = (text) =>
  text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.startsWith("npm ") || line.startsWith("npx "));

/**
 * @param {string} rel
 * @param {string} before
 * @param {string} after
 * @returns {string | null}
 */
function specialRules(rel, before, after) {
  if (LINT.test(rel) && ignoreEntries(after) > ignoreEntries(before))
    return "Neue Einträge in Ignore-Listen sind verboten.";
  if (HUSKY.test(rel) && npmLines(before).some((line) => !npmLines(after).includes(line)))
    return "`npm`-Befehle aus den Git-Hooks zu entfernen ist verboten.";
  if (SETTINGS.test(rel)) return settingsChange(before, after);
  return null;
}

/** @param {string} text @param {RegExp} pattern */
const count = (text, pattern) => (text.match(pattern) ?? []).length;

/**
 * @param {string} rel Path relative to the project, with forward slashes.
 * @param {string} before File content before the change ("" for a new file).
 * @param {string} after File content after the change.
 * @returns {string | null} Reason to block, or null.
 */
export function checkProtectedChange(rel, before, after) {
  for (const rule of COUNT_RULES) {
    if (!rule.file.test(rel)) continue;
    const diff = count(after, rule.pattern) - count(before, rule.pattern);
    if (rule.block === "rise" ? diff > 0 : diff < 0) return `${rule.reason} ${ASK}`;
  }
  const special = specialRules(rel, before, after);
  return special === null ? null : `${special} ${ASK}`;
}

/**
 * @param {string} text
 * @param {string} oldText
 * @param {string} newText
 * @param {boolean} all
 * @returns {string | null} The text after the replacement, or null when `oldText` is missing.
 */
function replace(text, oldText, newText, all) {
  const at = text.indexOf(oldText);
  if (oldText === "" || at < 0) return null;
  if (all) return text.split(oldText).join(newText);
  return text.slice(0, at) + newText + text.slice(at + oldText.length);
}

/** @param {unknown} value */
const str = (value) => (typeof value === "string" ? value : "");

/**
 * The file before and after a Write/Edit/MultiEdit/NotebookEdit. When an edit does not apply to the
 * current file, its old and new strings are compared instead.
 * @param {Record<string, unknown>} input tool_input of the hook.
 * @param {string} current Current file content ("" when the file does not exist).
 * @returns {{ before: string, after: string }}
 */
export function changeOf(input, current) {
  if (typeof input.content === "string") return { before: current, after: input.content };
  if (typeof input.new_source === "string")
    return { before: current, after: current + input.new_source };
  const edits = Array.isArray(input.edits)
    ? /** @type {Record<string, unknown>[]} */ (input.edits)
    : [input];
  let after = current;
  for (const edit of edits) {
    const next = replace(
      after,
      str(edit.old_string),
      str(edit.new_string),
      edit.replace_all === true,
    );
    if (next === null) {
      return {
        before: edits.map((e) => str(e.old_string)).join("\n"),
        after: edits.map((e) => str(e.new_string)).join("\n"),
      };
    }
    after = next;
  }
  return { before: current, after };
}
