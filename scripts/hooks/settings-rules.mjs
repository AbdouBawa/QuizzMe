// Edit/Write on .claude/settings*.json: the guard hooks, deny rules and permission mode stay.

const GUARD = "scripts/hooks/guard.mjs";

/**
 * @param {string} text
 * @returns {unknown}
 */
const parseJson = (text) => JSON.parse(text);

/**
 * @param {unknown} value
 * @returns {Record<string, unknown>}
 */
const obj = (value) =>
  typeof value === "object" && value !== null && !Array.isArray(value)
    ? /** @type {Record<string, unknown>} */ (value)
    : {};

/**
 * @param {unknown} value
 * @returns {unknown[]}
 */
const list = (value) => (Array.isArray(value) ? /** @type {unknown[]} */ (value) : []);

/** @param {unknown} value */
const strings = (value) => list(value).map((entry) => JSON.stringify(entry));

/**
 * Every (matcher, command, timeout) of a guard hook for one event.
 * @param {Record<string, unknown>} settings
 * @param {string} event
 * @returns {string[]}
 */
function guardHooks(settings, event) {
  return list(obj(settings.hooks)[event]).flatMap((group) => {
    const { matcher, hooks } = obj(group);
    const matchers = (typeof matcher === "string" ? matcher : "*").split("|");
    return list(hooks)
      .map(obj)
      .filter((hook) => typeof hook.command === "string" && hook.command.includes(GUARD))
      .flatMap((hook) => matchers.map((m) => JSON.stringify([m, hook.command, hook.timeout])));
  });
}

/**
 * @param {string[]} before
 * @param {string[]} after
 */
const lost = (before, after) => before.some((entry) => !after.includes(entry));

/**
 * @param {Record<string, unknown>} prev
 * @param {Record<string, unknown>} next
 * @returns {string | null}
 */
function permissionChange(prev, next) {
  const before = obj(prev.permissions);
  const after = obj(next.permissions);
  if (lost(strings(before.deny), strings(after.deny)))
    return "`deny`-Regeln in den Claude-Einstellungen dürfen nicht entfernt werden.";
  if (strings(after.allow).length > strings(before.allow).length)
    return "Erlaubnis-Regeln (`allow`) gehören nicht in die Projekt-Einstellungen. Den Nutzer fragen.";
  if (JSON.stringify(after.defaultMode) !== JSON.stringify(before.defaultMode))
    return "`defaultMode` darf nur der Nutzer ändern.";
  const prevEnv = obj(prev.env);
  const changedEnv = Object.entries(obj(next.env)).some(
    ([key, value]) => JSON.stringify(prevEnv[key]) !== JSON.stringify(value),
  );
  if (changedEnv)
    return "Neue oder geänderte Umgebungsvariablen (`env`) setzt nur der Nutzer (z. B. `HUSKY`, `npm_config_*`).";
  return null;
}

/**
 * @param {string} before File content before the change ("" for a new file).
 * @param {string} after File content after the change.
 * @returns {string | null} Reason to block, or null.
 */
export function settingsChange(before, after) {
  /** @type {Record<string, unknown>} */
  let next;
  try {
    next = obj(parseJson(after));
  } catch {
    return "Die Claude-Einstellungen müssen gültiges JSON bleiben (sonst fallen alle Hooks weg).";
  }
  /** @type {Record<string, unknown>} */
  let prev = {};
  try {
    prev = obj(parseJson(before));
  } catch {
    // A new or broken file: compare against nothing.
  }
  if (next.disableAllHooks !== undefined && next.disableAllHooks !== false)
    return "`disableAllHooks` ist verboten: die Guard-Hooks bleiben an.";
  for (const event of Object.keys(obj(prev.hooks))) {
    if (lost(guardHooks(prev, event), guardHooks(next, event)))
      return `Der Guard-Hook für ${event} darf nicht entfernt oder geändert werden.`;
  }
  return permissionChange(prev, next);
}
