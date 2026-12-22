"use client";

import { HINTS_PER_DUEL, HINT_COST, UNUSED_HINT_BONUS, type Hint } from "@quizzme/quiz-core";
import { Box, Button, Typography } from "@quizzme/ui";
import { useTranslations } from "next-intl";
import { useId } from "react";
import { VISUALLY_HIDDEN } from "@/quiz/visually-hidden";

export interface HintButtonProps {
  /** Choice questions lose half of the answers, typed ones show the first letter. */
  readonly kind: "choice" | "type";
  readonly hint: Hint | null;
  /** Labels of the answers the hint took away, read out to screen readers. */
  readonly removedLabels: readonly string[];
  /** Hints that may still be taken in this duel. */
  readonly left: number;
  /** False if saved hints bring no points, so the price does not promise any. */
  readonly earnsBonus?: boolean;
  readonly timeLeftMs: number;
  readonly onHint: () => void;
}

/** One dot per joker of the duel; used ones are empty. */
function Dots({ left }: { left: number }) {
  return (
    <Box component="span" aria-hidden sx={{ display: "inline-flex", gap: 0.5 }}>
      {Array.from({ length: HINTS_PER_DUEL }, (_, index) => (
        <Box
          key={index}
          component="span"
          sx={{
            width: 10,
            height: 10,
            borderRadius: "50%",
            border: "2px solid currentColor",
            bgcolor: index < left ? "currentColor" : "transparent",
          }}
        />
      ))}
    </Box>
  );
}

/** What the joker costs and what saving it brings; nothing once all are used. */
function usePrice({ left, earnsBonus = true }: Pick<HintButtonProps, "left" | "earnsBonus">) {
  const t = useTranslations("Question");
  if (left === 0) return null;
  return earnsBonus
    ? t("hintPrice", { cost: HINT_COST, bonus: UNUSED_HINT_BONUS })
    : t("hintCostOnly", { cost: HINT_COST });
}

/** What the joker did, for screen readers; everyone else sees it at the answers themselves. */
function HintNews({ hint, removedLabels }: Pick<HintButtonProps, "hint" | "removedLabels">) {
  const t = useTranslations("Question");
  return (
    <Box aria-live="polite" sx={VISUALLY_HIDDEN}>
      {hint?.kind === "letter" ? t("hintLetter", { letter: hint.letter }) : null}
      {hint?.kind === "remove" ? t("hintRemoved", { answers: removedLabels.join(", ") }) : null}
    </Box>
  );
}

/**
 * The joker: limited per duel, once per question. It costs points and saving it brings some, and
 * the player reads both before using it. It sits right below the answers it acts on, far away
 * from "give up".
 */
export function HintButton(props: HintButtonProps) {
  const t = useTranslations("Question");
  const { hint, left } = props;
  const priceId = useId();
  const price = usePrice(props);
  const blocked = props.timeLeftMs <= 0 || hint !== null || left === 0;
  const label = props.kind === "choice" ? t("hintButton") : t("hintLetterButton");
  return (
    <Box sx={{ position: "relative", justifySelf: "center", textAlign: "center" }}>
      {/* Not `disabled`: keyboard users would lose the focus in the middle of the round. */}
      <Button
        variant="contained"
        color="warning"
        aria-disabled={blocked}
        aria-describedby={priceId}
        onClick={() => {
          if (!blocked) props.onHint();
        }}
        sx={{
          gap: 1.25,
          px: 3,
          fontWeight: 800,
          opacity: blocked ? 0.55 : 1,
          pointerEvents: blocked ? "none" : undefined,
        }}
      >
        {hint ? t("hintTaken") : label}
        <Dots left={left} />
        <Box component="span" sx={VISUALLY_HIDDEN}>
          {t("hintsLeft", { left })}
        </Box>
      </Button>
      <Typography
        id={priceId}
        variant="caption"
        color="text.secondary"
        sx={{ display: "block", mt: 0.5 }}
      >
        {hint ? t("hintCost", { cost: HINT_COST }) : price}
      </Typography>
      <HintNews hint={hint} removedLabels={props.removedLabels} />
    </Box>
  );
}
