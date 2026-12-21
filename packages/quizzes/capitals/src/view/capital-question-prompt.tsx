import type { PublicQuestion } from "@quizzme/quiz-core";
import { Stack, Typography } from "@quizzme/ui";
import type { CapitalPrompt } from "../logic";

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
      <span
        className={`fi fi-${code}`}
        aria-hidden="true"
        style={{ width: "8rem", height: "6rem", backgroundSize: "contain" }}
      />
      <Typography variant="h3" component="p" sx={{ textAlign: "center" }}>
        {label}
      </Typography>
    </Stack>
  );
}
