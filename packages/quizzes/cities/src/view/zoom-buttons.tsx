import { Box, Button } from "@quizzme/ui";
import { zoomCamera, ZOOM_STEP } from "./camera";
import type { MoveCamera } from "./use-map-gestures";

export interface ZoomLabels {
  readonly zoomIn: string;
  readonly zoomOut: string;
}

const BUTTON = { minWidth: 44, width: 44, height: 44, p: 0, fontSize: "1.5rem" } as const;

export function ZoomButtons({ labels, move }: { labels: ZoomLabels; move: MoveCamera }) {
  const zoom = (factor: number) => () => {
    move((camera) => zoomCamera(camera, factor));
  };
  return (
    <Box sx={{ position: "absolute", right: 8, bottom: 8, display: "grid", gap: 0.75 }}>
      <Button variant="contained" aria-label={labels.zoomIn} onClick={zoom(ZOOM_STEP)} sx={BUTTON}>
        +
      </Button>
      <Button
        variant="contained"
        aria-label={labels.zoomOut}
        onClick={zoom(1 / ZOOM_STEP)}
        sx={BUTTON}
      >
        −
      </Button>
    </Box>
  );
}
