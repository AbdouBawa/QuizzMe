import { Box } from "@quizzme/ui";
import { FLAG_ASSET_BASE } from "./flag-prompt";

/** A few well-known flags, fanned out, for the quiz tile in the setup. Decorative only. */
const PREVIEW_CODES = ["de", "jp", "br"] as const;

export function FlagsPreview() {
  return (
    <Box aria-hidden sx={{ position: "relative", height: 56, width: 104 }}>
      {PREVIEW_CODES.map((code, i) => (
        <Box
          key={code}
          component="img"
          src={`${FLAG_ASSET_BASE}/${code}.svg`}
          alt=""
          draggable={false}
          sx={{
            position: "absolute",
            left: i * 26,
            top: i % 2 === 0 ? 4 : 12,
            width: 52,
            aspectRatio: "4 / 3",
            objectFit: "contain",
            filter: "drop-shadow(0 1px 3px rgba(0, 0, 0, 0.3))",
            transform: `rotate(${String((i - 1) * 8)}deg)`,
          }}
        />
      ))}
    </Box>
  );
}
