import { Box } from "@quizzme/ui";
import { mapColors } from "./map-colors";

/** A few simple land blobs with one highlighted, for the quiz tile in the setup. Decorative only. */
export function MapPreview() {
  return (
    <Box
      component="svg"
      aria-hidden
      viewBox="0 0 104 56"
      sx={{ height: 56, width: 104, display: "block" }}
    >
      <rect x="0" y="0" width="104" height="56" rx="10" fill={mapColors.sea} />
      <path d="M10 16c8-8 22-6 26 2s-2 14-10 16-20-2-16-18z" fill={mapColors.land} />
      <path d="M42 10c10-4 24 0 28 8s-4 12-12 14-20-8-16-22z" fill={mapColors.target} />
      <circle cx="56" cy="21" r="16" fill="none" stroke={mapColors.ring} strokeWidth="2.5" />
      <path d="M74 32c8-6 22-2 22 8s-14 12-22 6-4-12 0-14z" fill={mapColors.land} />
    </Box>
  );
}
