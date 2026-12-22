import { Box, useTheme } from "@quizzme/ui";
import { mapColors, type WorldAtlas } from "@quizzme/ui/world-map";
import { useRef, useState } from "react";
import { citiesByDistance, type GeoPoint } from "../logic";
import { homeCamera, type Camera } from "./camera";
import { CityMarker } from "./city-marker";
import { MiniMap } from "./mini-map";
import { useElementSize, type PixelSize } from "./use-element-size";
import { useMapGestures, type MoveCamera } from "./use-map-gestures";
import { WorldPaths } from "./world-paths";
import { ZoomButtons, type ZoomLabels } from "./zoom-buttons";

/** The start crop reaches about as far as this many neighbouring cities. */
const NEIGHBOR = 6;
/** Smaller maps (side by side in the learn mode) show only the map and the point. */
const CONTROLS_FROM: PixelSize = { width: 240, height: 130 };

/** Keeps the ring around the point free of the small map (pixels). */
const MARGIN = 32;

export interface CityMapProps {
  readonly atlas: WorldAtlas;
  readonly target: GeoPoint;
  /** Accessible name of the map image. */
  readonly label: string;
  /** The city's name, only once the question is resolved. */
  readonly solutionLabel: string | null;
  readonly zoomLabels: ZoomLabels;
}

/** The camera of one question: the start crop until the player zooms or drags. */
function useCamera(home: Camera) {
  const [moved, setMoved] = useState<Camera | null>(null);
  const move: MoveCamera = (change) => {
    setMoved((camera) => change(camera ?? home));
  };
  return { camera: moved ?? home, move };
}

/** The name of the city above its point; a box of no width keeps it centred in both directions. */
function NameTag({ at: [x, y], name }: { at: readonly [number, number]; name: string }) {
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: Math.max(8, y - 52),
        width: 0,
        display: "flex",
        justifyContent: "center",
        pointerEvents: "none",
        zIndex: 1,
      }}
    >
      <Box
        data-testid="city-name"
        sx={{
          px: 1.5,
          py: 0.5,
          borderRadius: 99,
          bgcolor: "primary.main",
          color: "primary.contrastText",
          fontWeight: 800,
          whiteSpace: "nowrap",
        }}
      >
        {name}
      </Box>
    </div>
  );
}

export function CityMap({ atlas, target, label, solutionLabel, zoomLabels }: CityMapProps) {
  const theme = useTheme();
  const svg = useRef<SVGSVGElement>(null);
  const size = useElementSize(svg);
  const point = atlas.pointOf(target.lon, target.lat);
  const neighborKm = citiesByDistance(target)[NEIGHBOR - 1]?.km ?? 0;
  const { camera, move } = useCamera(homeCamera(point, neighborKm, size.width / size.height));
  const unit = camera.width / size.width;
  const height = size.height * unit;
  // Small maps are still pictures: they must not catch the scrolling of the page around them.
  const roomy = size.width >= CONTROLS_FROM.width && size.height >= CONTROLS_FROM.height;
  const gestures = useMapGestures(svg, move, unit, roomy);
  const onScreen = [
    (point[0] - camera.x) / unit + size.width / 2,
    (point[1] - camera.y) / unit + size.height / 2,
  ] as const;
  // The small map covers the lower start corner: it steps aside when the point is dragged there.
  const fromStart = theme.direction === "rtl" ? size.width - onScreen[0] : onScreen[0];
  const mini = Math.min(size.width * 0.34, 180);
  const covered = fromStart < mini + MARGIN && onScreen[1] > size.height - mini / 2 - MARGIN;
  return (
    <Box
      sx={{
        position: "relative",
        width: "100%",
        height: "100%",
        minHeight: 0,
        overflow: "hidden",
        borderRadius: "20px",
        border: "1px solid",
        borderColor: "divider",
      }}
    >
      <svg
        ref={svg}
        role="img"
        aria-label={label}
        viewBox={[camera.x - camera.width / 2, camera.y - height / 2, camera.width, height].join(
          " ",
        )}
        {...gestures}
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          background: mapColors.sea,
          touchAction: roomy ? "none" : "auto",
          cursor: roomy ? "grab" : "default",
        }}
      >
        <WorldPaths shapes={atlas.shapes} fill={mapColors.land} stroke={mapColors.border} />
        <CityMarker point={point} unit={unit} />
      </svg>
      {solutionLabel !== null && <NameTag at={onScreen} name={solutionLabel} />}
      {roomy && !covered && <MiniMap shapes={atlas.shapes} point={point} />}
      {roomy && <ZoomButtons labels={zoomLabels} move={move} />}
    </Box>
  );
}
