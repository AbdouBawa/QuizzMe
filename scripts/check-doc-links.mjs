// Checks that relative Markdown links point to existing files or folders (no network, no #anchors).
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const SKIP_DIRS = new Set(["node_modules", ".next", ".local", ".git", "prototype", "fixtures"]);
const SKIP_FILES = new Set(["packages/backend/AGENTS.md", "packages/backend/CLAUDE.md"]);

/**
 * @param {string} dir
 * @param {string} root
 * @returns {string[]} Markdown files (relative to root).
 */
export function findMarkdown(dir, root) {
  /** @type {string[]} */
  const found = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const rel = relative(root, full).split(sep).join("/");
    if (statSync(full).isDirectory()) {
      if (!SKIP_DIRS.has(name)) found.push(...findMarkdown(full, root));
    } else if (name.endsWith(".md") && !SKIP_FILES.has(rel)) found.push(rel);
  }
  return found;
}

/**
 * Link targets of one Markdown text, without code blocks and inline code.
 * @param {string} markdown
 * @returns {string[]}
 */
export function linkTargets(markdown) {
  const text = markdown.replace(/```[\s\S]*?```/g, "").replace(/`[^`\n]*`/g, "");
  return [...text.matchAll(/\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g)].map((m) => m[1] ?? "");
}

/**
 * @param {string} root Project root.
 * @param {string[]} files Markdown files relative to root.
 * @returns {string[]} One message per broken link.
 */
export function findBrokenLinks(root, files) {
  /** @type {string[]} */
  const broken = [];
  for (const file of files) {
    for (const target of linkTargets(readFileSync(join(root, file), "utf8"))) {
      if (/^([a-z][a-z0-9+.-]*:|#|\/\/)/i.test(target)) continue;
      const path = target.split("#")[0]?.split("?")[0] ?? "";
      if (path !== "" && !existsSync(resolve(root, dirname(file), decodeURIComponent(path)))) {
        broken.push(`${file}: kaputter Link ${target}`);
      }
    }
  }
  return broken;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  const broken = findBrokenLinks(root, findMarkdown(root, root));
  if (broken.length > 0) {
    process.stderr.write(`${broken.join("\n")}\n`);
    process.exit(1);
  }
}
