import { Box } from "@quizzme/ui";
import { mapColors } from "@quizzme/ui/world-map";

const PULSE = {
  "@keyframes quizzme-pulse": {
    from: { transform: "scale(1)", opacity: 1 },
    to: { transform: "scale(2.6)", opacity: 0 },
  },
  transformBox: "fill-box",
  transformOrigin: "center",
  animation: "quizzme-pulse 1.4s ease-out infinite",
  "@media (prefers-reduced-motion: reduce)": { animation: "none", transform: "scale(1.7)" },
} as const;

/** The point of the city with a ring around it, the same size on screen at every zoom level. */
export function CityMarker({
  point: [x, y],
  unit,
}: {
  point: readonly [number, number];
  /** SVG units per pixel. */
  unit: number;
}) {
  return (
    <>
      <Box
        component="circle"
        cx={x}
        cy={y}
        r={11 * unit}
        fill="none"
        stroke={mapColors.target}
        strokeWidth={3 * unit}
        sx={PULSE}
      />
      <circle
        data-testid="city-dot"
        cx={x}
        cy={y}
        r={8 * unit}
        fill={mapColors.target}
        stroke={mapColors.land}
        strokeWidth={3 * unit}
      />
    </>
  );
}
