// @vitest-environment jsdom
// Requirement: only a real reload brings the running game back.
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { newLocalDuel, saveGame, STORAGE_KEY } from "@/features/duel/local/local-duel-storage";
import { resumeAfterReload } from "@/features/duel/local/resume-after-reload";
import { DEFAULT_SETTINGS } from "@/features/duel/types";

const NOW = 5_000_000;
const game = { settings: DEFAULT_SETTINGS, seed: 7, startedAt: NOW };

function openedBy(type: "reload" | "navigate" | "back_forward", name = location.href) {
  const entry = { type, name, entryType: "navigation", startTime: 0, duration: 0 };
  vi.spyOn(performance, "getEntriesByType").mockReturnValue([{ ...entry, toJSON: () => entry }]);
}

beforeEach(() => {
  sessionStorage.clear();
  saveGame(sessionStorage, game, newLocalDuel(game, "de"));
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("resume after reload", () => {
  test("a reload brings the game back", () => {
    openedBy("reload");
    expect(resumeAfterReload("de", NOW + 1_000)?.game).toEqual(game);
  });

  test("a reload of another page of the app, then a click to the game, does not", () => {
    openedBy("reload", new URL("/de", location.href).href);
    history.replaceState(null, "", "/de/play");
    expect(resumeAfterReload("de", NOW + 1_000)).toBeNull();
    history.replaceState(null, "", "/");
  });

  test.each(["navigate", "back_forward"] as const)(
    "opening the page by %s does not, and the old game is removed",
    (type) => {
      openedBy(type);
      expect(resumeAfterReload("de", NOW + 1_000)).toBeNull();
      expect(sessionStorage.getItem(STORAGE_KEY)).toBeNull();
    },
  );
});
