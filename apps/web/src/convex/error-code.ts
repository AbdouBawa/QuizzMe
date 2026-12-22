/** The short code of a ConvexError (e.g. "duel-full"), or null for any other failure. */
export function errorCode(error: unknown): string | null {
  if (!(error instanceof Error) || !("data" in error)) return null;
  return typeof error.data === "string" ? error.data : null;
}
