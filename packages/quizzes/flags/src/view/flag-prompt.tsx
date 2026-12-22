import type { PublicQuestion } from "@quizzme/quiz-core";
import { Box } from "@quizzme/ui";
import type { FlagPrompt as FlagPromptPayload } from "../logic/flags-quiz";

/**
 * What the flag view can show: a flag by ISO code (local games) or an opaque asset id
 * (online duels, so the file name does not reveal the country).
 */
export type FlagViewPrompt =
  FlagPromptPayload | { readonly kind: "flag-asset"; readonly asset: string };

/** The app serves the flag-icons SVGs (4:3) under this path, e.g. /flags/td.svg. */
export const FLAG_ASSET_BASE = "/flags";
/** Opaque flag assets for online duels (T7). */
export const OPAQUE_FLAG_ASSET_BASE = "/fa";

export function isFlagViewPrompt(prompt: unknown): prompt is FlagViewPrompt {
  if (typeof prompt !== "object" || prompt === null || !("kind" in prompt)) return false;
  if (prompt.kind === "flag") return "code" in prompt && typeof prompt.code === "string";
  return prompt.kind === "flag-asset" && "asset" in prompt && typeof prompt.asset === "string";
}

export function flagSource(prompt: FlagViewPrompt): string {
  return prompt.kind === "flag"
    ? `${FLAG_ASSET_BASE}/${prompt.code}.svg`
    : `${OPAQUE_FLAG_ASSET_BASE}/${prompt.asset}.svg`;
}

export interface FlagPromptProps {
  readonly question: PublicQuestion<FlagViewPrompt>;
  /** Neutral accessible label, e.g. "Flag". Never the country name. */
  readonly label: string;
}

/** Renders the flag of a question. */
export function FlagPrompt({ question, label }: FlagPromptProps) {
  return (
    <Box
      component="img"
      src={flagSource(question.prompt)}
      alt={label}
      draggable={false}
      sx={{
        display: "block",
        // Fills the room the game screen gives it.
        width: "100%",
        height: "100%",
        // Whole flag, never cropped: some flags (Nepal) are not rectangular, so the shadow follows
        // the shape of the image instead of a rounded frame.
        objectFit: "contain",
        filter: "drop-shadow(0 2px 6px rgba(0, 0, 0, 0.3))",
        mx: "auto",
      }}
    />
  );
}
