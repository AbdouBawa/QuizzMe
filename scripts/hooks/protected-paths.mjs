// Files whose change would loosen linting, type checking, git hooks or the guard itself.

/** A path (relative or absolute) that names a protected file or folder. */
export const PROTECTED =
  /(^|\/)(eslint\.config\.[cm]?[jt]s|tsconfig[\w.*-]*\.json|\.oxlintrc[\w.]*|\.markdownlint[\w.-]*|\.npmrc|\.huskyrc)$|(^|\/)\.husky(\/|$)|(^|\/)\.claude\/settings|(^|\/)scripts\/hooks(\/|$)|(^|\/)packages\/config\/eslint(\/|$)|(^|\/)\.git\/(config|hooks)(\/|$)|husky\/init\.sh$/i;

/** Folders that contain protected files: deleting or moving them removes the files too. */
const PARENTS = new Set([".", "..", "*", ".*", "scripts", "packages", ".claude", ".git"]);
const NESTED_PARENTS = /(^|\/)(scripts\/hooks|packages\/config|\.claude|\.husky)$/i;

/** Mentions of protected files inside script text (`node -e "..."`). */
export const PROTECTED_MENTION =
  /eslint\.config|tsconfig[\w.-]*\.json|\.oxlintrc|\.markdownlint|\.npmrc|\.husky|\.claude\/settings|scripts\/hooks|packages\/config|\.git\/(config|hooks)/i;

/**
 * @param {string} target A write target from the shell (file, folder or glob).
 * @returns {boolean}
 */
export function isProtectedTarget(target) {
  const path = target.replace(/^(\.\/)+(?=.)/, "").replace(/(.)\/+$/, "$1");
  if (path === "" || path === "/dev/null") return false;
  return PROTECTED.test(path) || PARENTS.has(path.toLowerCase()) || NESTED_PARENTS.test(path);
}
