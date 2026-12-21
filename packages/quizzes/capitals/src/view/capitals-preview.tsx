import { Box } from "@quizzme/ui";

/** A flag with a star marker (the capital), for the quiz tile in the setup. Decorative only. */
export function CapitalsPreview() {
  return (
    <Box aria-hidden sx={{ position: "relative", height: 56, width: 104 }}>
      <Box
        component="img"
        src="/flags/dk.svg"
        alt=""
        draggable={false}
        sx={{
          position: "absolute",
          left: 20,
          top: 4,
          width: 64,
          aspectRatio: "4 / 3",
          objectFit: "contain",
          filter: "drop-shadow(0 1px 3px rgba(0, 0, 0, 0.3))",
        }}
      />
      <Box
        component="svg"
        viewBox="0 0 24 24"
        sx={{ position: "absolute", right: 8, bottom: 0, width: 28, height: 28 }}
      >
        <path
          d="M12 2l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 16.8 6.1 20.1l1.3-6.6L2.5 8.9l6.6-.8z"
          fill="currentColor"
        />
      </Box>
    </Box>
  );
}
