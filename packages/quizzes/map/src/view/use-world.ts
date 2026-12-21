import { useEffect, useState } from "react";
import { loadWorld, type MapShape } from "./world-geometry";

/** The projected world shapes, or null while loading (or if loading failed). */
export function useWorld(): readonly MapShape[] | null {
  const [shapes, setShapes] = useState<readonly MapShape[] | null>(null);
  useEffect(() => {
    let active = true;
    loadWorld().then(
      (loaded) => {
        if (active) setShapes(loaded);
      },
      (error: unknown) => {
        console.error(error);
      },
    );
    return () => {
      active = false;
    };
  }, []);
  return shapes;
}
