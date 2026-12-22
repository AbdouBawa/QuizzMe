// Requirements: countdowns are right on devices with a wrong clock, the guest survives a reload,
// and every backend error a player can cause has its own text.
import { describe, expect, test, vi } from "vitest";
import { errorKey } from "@/features/duel/online/online-message";
import {
  createToken,
  loadGuest,
  NAME_KEY,
  saveName,
  TOKEN_KEY,
  type GuestStorage,
} from "@/features/duel/online/guest-storage";
import { clockOffset, measureOffset, timeLeft } from "@/features/duel/online/server-clock";

function memoryStorage(initial: Record<string, string> = {}): GuestStorage {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    },
  };
}

const FIVE_MINUTES = 300_000;

// next-intl's navigation needs Next's bundler; the logic here does not use it.
vi.mock("@/i18n/navigation", () => ({ Link: () => null }));

const blocked = () => {
  throw new Error("blocked");
};
const convexError = (code: string) => Object.assign(new Error("server"), { data: code });

describe("server clock", () => {
  test("a device that is five minutes ahead still shows the right time", () => {
    // Sent at server time 1000, answered at 1050, received at 1100.
    const device = (server: number) => server + FIVE_MINUTES;
    const offset = clockOffset({ sentAt: device(1000), serverNow: 1050, receivedAt: device(1100) });
    expect(offset).toBe(-FIVE_MINUTES);
    expect(timeLeft(16_000, device(6_000) + offset, 15_000)).toBe(10_000);
  });

  test("the faster of two measurements counts", async () => {
    // Trip 1 takes 1000 ms and is off by 400; trip 2 takes 20 ms and is exact.
    const device = [0, 1000, 2000, 2020];
    const server = [100, 2010];
    const offset = await measureOffset(
      () => Promise.resolve(server.shift() ?? 0),
      () => device.shift() ?? 0,
    );
    expect(offset).toBe(0);
  });

  test("time left stays between zero and the limit", () => {
    expect(timeLeft(1_000, 5_000, 15_000)).toBe(0);
    expect(timeLeft(99_000, 5_000, 15_000)).toBe(15_000);
  });
});

describe("guest storage", () => {
  test("creates a token in the format the server accepts, and keeps it", () => {
    const storage = memoryStorage();
    const first = loadGuest(storage);
    expect(first.token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(first.name).toBeNull();
    saveName(storage, "Ada");
    expect(loadGuest(storage)).toEqual({ token: first.token, name: "Ada" });
  });

  test("replaces a damaged token but keeps the name", () => {
    const storage = memoryStorage({ [TOKEN_KEY]: "broken", [NAME_KEY]: "Ada" });
    const guest = loadGuest(storage);
    expect(guest.token).not.toBe("broken");
    expect(guest.name).toBe("Ada");
    expect(storage.getItem(TOKEN_KEY)).toBe(guest.token);
  });

  test("still gives a guest when the storage is missing or blocked", () => {
    expect(loadGuest(null).token).toHaveLength(43);
    expect(loadGuest({ getItem: blocked, setItem: blocked }).token).toHaveLength(43);
  });

  test("a blocked storage keeps the same guest from page to page", async () => {
    vi.resetModules();
    const page = await import("@/features/duel/online/guest-storage");
    const storage = { getItem: blocked, setItem: blocked };
    const host = page.loadGuest(storage);
    page.saveName(storage, "Ada");
    expect(page.loadGuest(storage)).toEqual({ token: host.token, name: "Ada" });
  });

  test("two tokens are never the same", () => {
    expect(createToken()).not.toBe(createToken());
  });
});

describe("error texts", () => {
  test("known codes keep their own text, everything else gets the general one", () => {
    expect(errorKey(convexError("duel-full"))).toBe("duel-full");
    expect(errorKey(convexError("duel-not-found"))).toBe("duel-not-found");
    expect(errorKey(convexError("question-drift"))).toBe("unknown");
    expect(errorKey(new Error("offline"))).toBe("unknown");
  });
});
