import { useEffect, useState } from "react";
import { loadWorld, type MapShape } from "./world-geometry";

/** Pause before the next try after a failed download. */
const RETRY_MS = 1_500;

/** The projected world shapes, or null until they are loaded. A failed download is retried. */
export function useWorld(): readonly MapShape[] | null {
  const [shapes, setShapes] = useState<readonly MapShape[] | null>(null);
  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const load = () => {
      loadWorld().then(
        (loaded) => {
          if (active) setShapes(loaded);
        },
        (error: unknown) => {
          console.error(error);
          if (active) timer = setTimeout(load, RETRY_MS);
        },
      );
    };
    load();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, []);
  return shapes;
}
