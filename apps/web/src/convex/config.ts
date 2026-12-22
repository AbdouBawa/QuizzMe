/** Address of the local backend started by `npm run backend:dev`. */
const LOCAL_URL = "http://127.0.0.1:3210";

/**
 * The Convex URL, or null when online duels are not set up. Only development falls back to the
 * local backend; a production build without the variable simply has no online duels.
 */
export function convexUrl(): string | null {
  const configured = process.env.NEXT_PUBLIC_CONVEX_URL;
  if (configured !== undefined && configured !== "") return configured;
  return process.env.NODE_ENV === "development" ? LOCAL_URL : null;
}
