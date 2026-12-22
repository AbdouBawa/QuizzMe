import { Box } from "@quizzme/ui";
import { mapColors, type MapShape } from "@quizzme/ui/world-map";
import { useMemo } from "react";
import { WorldPaths } from "./world-paths";

function boundsOf(shapes: readonly MapShape[]): string {
  const left = Math.min(...shapes.map((shape) => shape.mainBounds[0][0]));
  const top = Math.min(...shapes.map((shape) => shape.mainBounds[0][1]));
  const right = Math.max(...shapes.map((shape) => shape.mainBounds[1][0]));
  const bottom = Math.max(...shapes.map((shape) => shape.mainBounds[1][1]));
  return [left, top, right - left, bottom - top].map((value) => value.toFixed(0)).join(" ");
}

/** The whole world in a corner, with a dot where the city is. Decorative. */
export function MiniMap({
  shapes,
  point,
}: {
  shapes: readonly MapShape[];
  point: readonly [number, number];
}) {
  const viewBox = useMemo(() => boundsOf(shapes), [shapes]);
  return (
    <Box
      component="svg"
      aria-hidden
      data-testid="mini-map"
      viewBox={viewBox}
      sx={{
        position: "absolute",
        left: 8,
        bottom: 8,
        width: "min(34%, 180px)",
        aspectRatio: "2 / 1",
        borderRadius: "12px",
        bgcolor: "primary.main",
        pointerEvents: "none",
      }}
    >
      <WorldPaths shapes={shapes} fill={mapColors.sea} stroke={null} />
      <circle cx={point[0]} cy={point[1]} r={26} fill="var(--mui-palette-warning-main)" />
    </Box>
  );
}
