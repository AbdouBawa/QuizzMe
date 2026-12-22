import { browserStorage, clearGame, resumeGame, type RunningGame } from "./local-duel-storage";

/**
 * True when this very page was loaded by the reload button, not by a link, address or history.
 * The entry describes the whole document and stays after moving on inside the app, so a reload of
 * another page (say, the start page) must not count.
 */
function isPageReload(): boolean {
  const [entry] = performance.getEntriesByType("navigation");
  if (entry === undefined || !("type" in entry) || entry.type !== "reload") return false;
  return new URL(entry.name, location.href).pathname === location.pathname;
}

/**
 * The saved game, but only after a real reload. Any other way back to the page starts at the
 * setup. Leaving the document (another site, the address bar) does not unmount the page, so an
 * old game can still be stored: it is removed here.
 */
export function resumeAfterReload(locale: string, now: number): RunningGame | null {
  const storage = browserStorage();
  if (isPageReload()) return resumeGame(storage, locale, now);
  clearGame(storage);
  return null;
}
