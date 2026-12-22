import type { PublicQuestion } from "@quizzme/quiz-core";
import { Box, Stack, Typography } from "@quizzme/ui";
import type { CapitalPrompt } from "../logic";

/** The app serves the flag SVGs (4:3) under this path, e.g. /flags/dk.svg (same as the flags quiz). */
const FLAG_ASSET_BASE = "/flags";

export interface CapitalQuestionPromptProps {
  readonly question: PublicQuestion<CapitalPrompt>;
  /** Localized name of the country (e.g. "Dänemark"); shown big under the flag. */
  readonly label: string;
}

/** The country whose capital is asked: its flag and its name. */
export function CapitalQuestionPrompt({ question, label }: CapitalQuestionPromptProps) {
  const code = question.prompt.countryId.toLowerCase();
  return (
    <Stack
      spacing={1}
      sx={{ alignItems: "center", height: "100%", width: "100%", containerType: "inline-size" }}
    >
      <Box
        component="img"
        src={`${FLAG_ASSET_BASE}/${code}.svg`}
        alt=""
        draggable={false}
        sx={{
          display: "block",
          // Takes the room that the name leaves free.
          flex: "1 1 0",
          minHeight: 0,
          maxWidth: "100%",
          objectFit: "contain",
          filter: "drop-shadow(0 2px 6px rgba(0, 0, 0, 0.3))",
        }}
      />
      <Typography
        component="p"
        sx={{
          textAlign: "center",
          fontWeight: 800,
          // Follows the width of the picture, so long names also fit in small previews.
          fontSize: "clamp(0.875rem, 6.7cqi, 2rem)",
          lineHeight: 1.15,
          maxWidth: "100%",
          overflowWrap: "anywhere",
        }}
      >
        {label}
      </Typography>
    </Stack>
  );
}
