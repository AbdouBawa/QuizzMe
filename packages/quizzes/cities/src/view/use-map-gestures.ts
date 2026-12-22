import { useEffect, useRef, type PointerEvent, type RefObject } from "react";
import { panCamera, zoomCamera, type Camera } from "./camera";

export type MoveCamera = (change: (camera: Camera) => Camera) => void;

type Position = readonly [number, number];

const spread = (points: ReadonlyMap<number, Position>): number => {
  const [a, b] = [...points.values()];
  return a && b ? Math.hypot(a[0] - b[0], a[1] - b[1]) : 0;
};

/** Drag with one finger or the mouse, pinch with two, zoom with the wheel. */
export function useMapGestures(
  ref: RefObject<SVGSVGElement | null>,
  move: MoveCamera,
  unitsPerPixel: number,
  enabled: boolean,
) {
  const points = useRef(new Map<number, Position>());

  // React's wheel listener is passive, so the page could not be kept from scrolling.
  useEffect(() => {
    const element = ref.current;
    if (element === null || !enabled) return undefined;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      move((camera) => zoomCamera(camera, Math.exp(event.deltaY * 0.002)));
    };
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      element.removeEventListener("wheel", onWheel);
    };
  }, [ref, move, enabled]);

  const end = (event: PointerEvent) => {
    points.current.delete(event.pointerId);
  };
  if (!enabled) return {};
  return {
    onPointerDown: (event: PointerEvent<SVGSVGElement>) => {
      // A right click opens a menu and may never report its end.
      if (event.button !== 0) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      points.current.set(event.pointerId, [event.clientX, event.clientY]);
    },
    onPointerMove: (event: PointerEvent) => {
      const last = points.current.get(event.pointerId);
      if (last === undefined) return;
      const before = spread(points.current);
      points.current.set(event.pointerId, [event.clientX, event.clientY]);
      const after = spread(points.current);
      // With two fingers each one moves the map half of its own way.
      const share = unitsPerPixel / points.current.size;
      const step = [event.clientX - last[0], event.clientY - last[1]] as const;
      move((camera) => {
        const moved = panCamera(camera, step, share);
        return before > 0 && after > 0 ? zoomCamera(moved, before / after) : moved;
      });
    },
    onPointerUp: end,
    onPointerCancel: end,
    onLostPointerCapture: end,
  };
}
