import { useEffect, useState } from "react";
import { loadWorld, loadWorldAtlas, type MapShape, type WorldAtlas } from "./world-geometry";

/** Pause before the next try after a failed download. */
const RETRY_MS = 1_500;

/** What `load` resolves to, or null until then. A failed download is retried. */
function useLoaded<T>(load: () => Promise<T>): T | null {
  const [value, setValue] = useState<T | null>(null);
  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const attempt = () => {
      load().then(
        (loaded) => {
          if (active) setValue(() => loaded);
        },
        (error: unknown) => {
          console.error(error);
          if (active) timer = setTimeout(attempt, RETRY_MS);
        },
      );
    };
    attempt();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [load]);
  return value;
}

/** The projected world shapes, or null until they are loaded. */
export const useWorld = (): readonly MapShape[] | null => useLoaded(loadWorld);

/** The shapes plus the projection of single points, or null until loaded. */
export const useWorldAtlas = (): WorldAtlas | null => useLoaded(loadWorldAtlas);
