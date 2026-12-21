// PreToolUse rules for Edit/Write: text that switches off linting or type checking.
import { isAbsolute, relative, sep } from "node:path";

/** Exempt from every content rule. */
const EXEMPT_ALL = [/^docs\//, /(^|\/)_generated\//, /^scripts\/hooks\//];
/** Exempt only from the comment-word rules (they name those words on purpose, e.g. in docs). */
const EXEMPT_COMMENT_WORDS = [
  /^packages\/config\/tests\//,
  /^packages\/config\/eslint\/base\.mjs$/,
  /\.md$/,
];

const MIN_DESCRIPTION = 10;

/** @type {{ pattern: RegExp, reason: string }[]} */
const LOOSENING = [
  {
    pattern: /noInlineConfig["']?\s*:\s*false/,
    reason: "`noInlineConfig: false` lockert das Linting.",
  },
  { pattern: /ignoreBuildErrors/, reason: "`ignoreBuildErrors` versteckt Build-Fehler." },
  { pattern: /ignoreDuringBuilds/, reason: "`ignoreDuringBuilds` versteckt Lint-Fehler im Build." },
  {
    pattern: /["']?(strict|strictNullChecks|noImplicitAny)["']?\s*:\s*false/,
    reason: "TypeScript-Strenge (`strict: false` u. ä.) darf nicht gelockert werden.",
  },
];

/** @type {{ pattern: RegExp, reason: string }[]} */
const COMMENT_WORDS = [
  { pattern: /eslint-(disable|enable)/, reason: "ESLint-Abschaltkommentare sind verboten." },
  { pattern: /oxlint-(disable|enable)/, reason: "oxlint-Abschaltkommentare sind verboten." },
  { pattern: /@ts-ignore|@ts-nocheck/, reason: "`@ts-ignore` und `@ts-nocheck` sind verboten." },
];

/**
 * `@ts-expect-error` is allowed only with a description of at least 10 characters.
 * @param {string} text
 */
function bareExpectError(text) {
  for (const m of text.matchAll(/@ts-expect-error([^\n]*)/g)) {
    const description = (m[1] ?? "")
      .replace(/^[\s:]+/, "")
      .replace(/\*\/\s*$/, "")
      .trim();
    if (description.length < MIN_DESCRIPTION) return true;
  }
  return false;
}

/**
 * @param {string} absPath
 * @param {string} projectDir
 */
function relPath(absPath, projectDir) {
  return relative(projectDir, absPath).split(sep).join("/");
}

/**
 * @param {string} absPath File being written.
 * @param {string} text Text being added (not the text being removed).
 * @param {string} projectDir
 * @returns {string | null} Reason to block, or null.
 */
export function checkContent(absPath, text, projectDir) {
  const rel = relPath(absPath, projectDir);
  // Only files of this project: scratch files elsewhere (e.g. the scratchpad) are not checked.
  if (rel.startsWith("..") || isAbsolute(rel)) return null;
  if (EXEMPT_ALL.some((re) => re.test(rel))) return null;
  const loosening = LOOSENING.find((rule) => rule.pattern.test(text));
  if (loosening) return loosening.reason;
  if (EXEMPT_COMMENT_WORDS.some((re) => re.test(rel))) return null;
  const word = COMMENT_WORDS.find((rule) => rule.pattern.test(text));
  if (word) return word.reason;
  return bareExpectError(text)
    ? "`@ts-expect-error` braucht eine Begründung (mindestens 10 Zeichen)."
    : null;
}
