// The guest identity in this browser (ADR-0014): a secret token and the last used name.
// The token is only ever sent to Convex functions, never logged or put into a URL.
export interface GuestStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface Guest {
  readonly token: string;
  /** Null until the player entered a name for the first time. */
  readonly name: string | null;
}

export const TOKEN_KEY = "quizzme.guest-token.v1";
export const NAME_KEY = "quizzme.guest-name.v1";
/** Same limit as on the server. */
export const MAX_NAME_LENGTH = 24;

const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;
const TOKEN_BYTES = 32;

/** 32 random bytes as base64url without padding (43 characters). */
export function createToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(TOKEN_BYTES));
  return btoa(String.fromCodePoint(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
}

/** The browser's localStorage, or null where it is missing or blocked. */
export function guestStorage(): GuestStorage | null {
  try {
    return globalThis.localStorage;
  } catch {
    return null;
  }
}

// Values this browser refuses to store. They last until the page is closed, so moving between
// pages keeps the guest and the host does not lose their own duel. Browser only: the online
// pages are never rendered on the server, where this would be shared between visitors.
const unsaved = new Map<string, string>();

function read(storage: GuestStorage | null, key: string): string | null {
  const kept = unsaved.get(key);
  if (kept !== undefined) return kept;
  try {
    return storage?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

function write(storage: GuestStorage | null, key: string, value: string): void {
  try {
    if (storage !== null) {
      storage.setItem(key, value);
      unsaved.delete(key);
      return;
    }
  } catch {
    // Storage full or blocked: keep the value in memory like a missing storage.
  }
  // Survives moving between pages, but not a reload.
  unsaved.set(key, value);
}

/** The saved guest; a missing or damaged token is replaced by a new one. */
export function loadGuest(storage: GuestStorage | null): Guest {
  const saved = read(storage, TOKEN_KEY);
  const token = saved !== null && TOKEN_PATTERN.test(saved) ? saved : createToken();
  if (token !== saved) write(storage, TOKEN_KEY, token);
  return { token, name: read(storage, NAME_KEY) };
}

export function saveName(storage: GuestStorage | null, name: string): void {
  write(storage, NAME_KEY, name);
}
