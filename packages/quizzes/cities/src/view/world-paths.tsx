import type { MapShape } from "@quizzme/ui/world-map";
import { memo } from "react";

/** All countries. Memoized: zooming and dragging only change the view box around them. */
export const WorldPaths = memo(function WorldPaths({
  shapes,
  fill,
  stroke,
}: {
  shapes: readonly MapShape[];
  fill: string;
  stroke: string | null;
}) {
  return shapes.map((shape, index) => (
    <path
      key={`${shape.key}-${String(index)}`}
      d={shape.d}
      fill={fill}
      stroke={stroke ?? "none"}
      strokeWidth={1}
      vectorEffect="non-scaling-stroke"
    />
  ));
});
