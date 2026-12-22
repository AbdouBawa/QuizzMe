import { Box } from "@quizzme/ui";
import { mapColors } from "@quizzme/ui/world-map";

/** A piece of coast with one city marked, for the quiz tile in the setup. Decorative only. */
export function CitiesPreview() {
  return (
    <Box
      component="svg"
      aria-hidden
      viewBox="0 0 104 56"
      sx={{ height: 56, width: 104, display: "block" }}
    >
      <rect x="0" y="0" width="104" height="56" rx="10" fill={mapColors.sea} />
      <path
        d="M16 20c12-12 34-10 46-4s28-4 30 12-14 22-34 20-30 2-40-6-8-16-2-22z"
        fill={mapColors.land}
      />
      <circle cx="52" cy="30" r="13" fill="none" stroke={mapColors.target} strokeWidth="2.5" />
      <circle cx="52" cy="30" r="6" fill={mapColors.target} />
    </Box>
  );
}
