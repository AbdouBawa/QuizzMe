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
    <Stack spacing={2} sx={{ alignItems: "center" }}>
      <Box
        component="img"
        src={`${FLAG_ASSET_BASE}/${code}.svg`}
        alt=""
        draggable={false}
        sx={{
          display: "block",
          width: 160,
          aspectRatio: "4 / 3",
          objectFit: "contain",
          filter: "drop-shadow(0 2px 6px rgba(0, 0, 0, 0.3))",
        }}
      />
      <Typography variant="h3" component="p" sx={{ textAlign: "center" }}>
        {label}
      </Typography>
    </Stack>
  );
}
