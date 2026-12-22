import { useEffect, useState, type RefObject } from "react";

export interface PixelSize {
  readonly width: number;
  readonly height: number;
}

/** The size of an element on screen; a 4:3 guess until it is measured. */
export function useElementSize(ref: RefObject<Element | null>): PixelSize {
  const [size, setSize] = useState<PixelSize>({ width: 320, height: 240 });
  useEffect(() => {
    const element = ref.current;
    if (element === null || typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(([entry]) => {
      if (entry === undefined) return;
      const { width, height } = entry.contentRect;
      if (width > 0 && height > 0) setSize({ width, height });
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
    };
  }, [ref]);
  return size;
}
