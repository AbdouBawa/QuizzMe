"use client";

import { Box, Button, Stack, Typography } from "@quizzme/ui";
import { useTranslations } from "next-intl";
import { useState } from "react";
import type { MemberState } from "@/convex/duel-client";
import { RematchButton } from "@/features/duel/result/rematch-button";
import { SettingsFields } from "@/features/duel/setup/settings-fields";
import type { DuelSettings } from "@/features/duel/types";
import { DuelInfo } from "./duel-info";
import { opponentName } from "./to-screen-props";
import { useRematch, type RematchProps } from "./use-rematch";

const NEWS = { me: "rematchWaiting", opponent: "rematchAsked" } as const;
/** Keeps the buttons in view while the player chooses. The outline hides tiles beside it. */
const STICKY = {
  position: "sticky",
  bottom: 0,
  zIndex: 1,
  py: 1.5,
  bgcolor: "background.default",
  outline: "8px solid",
  outlineColor: "background.default",
};

/** As a ref: brings the choice into view once, when it opens, also for keyboards. */
function goThere(element: HTMLElement | null) {
  element?.focus({ preventScroll: true });
  element?.scrollIntoView();
}

/**
 * Whose proposal stands, and for which game. While choosing, only one of the opponent matters,
 * because "propose" would replace it.
 */
function News({ duel, choosing }: { duel: MemberState; choosing: boolean }) {
  const t = useTranslations("Online");
  const { askedBy, settings } = duel.rematch;
  const hidden = choosing && askedBy !== "opponent";
  return (
    <Box component="output" sx={{ display: "block", textAlign: "center" }}>
      {askedBy === null || hidden ? null : (
        <Typography component="span" sx={{ display: "block", fontWeight: 800 }}>
          {t(NEWS[askedBy], { name: opponentName(duel) })}
        </Typography>
      )}
      {hidden ? null : <DuelInfo {...settings} />}
    </Box>
  );
}

/** Same opponent, no new link: the same game again, or another quiz and difficulty. */
export function Rematch(props: RematchProps) {
  const t = useTranslations("Online");
  const { duel } = props;
  const { error, sending, enter, propose, clearError } = useRematch(props);
  /** What the player is choosing right now; null while they are not choosing. */
  const [choice, setChoice] = useState<DuelSettings | null>(null);
  const { askedBy, next, settings } = duel.rematch;

  if (next !== null) {
    return (
      <RematchButton
        label={t("rematchOpen")}
        onClick={() => {
          enter(next.inviteCode);
        }}
      />
    );
  }
  const choosing = choice !== null;
  const answer = askedBy === "opponent" ? t("rematchAccept") : undefined;
  return (
    <Stack spacing={1.5}>
      {choosing ? (
        <Box
          component="fieldset"
          ref={goThere}
          tabIndex={-1}
          disabled={sending}
          aria-label={t("rematchChoose")}
          sx={{ display: "grid", gap: 2, border: 0, p: 0, minWidth: 0, scrollMarginTop: 12 }}
        >
          <SettingsFields value={choice} onChange={setChoice} />
        </Box>
      ) : null}
      <Stack spacing={1.5} sx={choosing ? STICKY : null}>
        <News duel={duel} choosing={choosing} />
        {error === null ? null : (
          <Typography role="alert" color="error">
            {t(`errors.${error}`)}
          </Typography>
        )}
        <Stack direction={choosing ? "row" : "column"} spacing={1.5}>
          <RematchButton
            label={choosing ? t("rematchPropose") : answer}
            waiting={sending || (!choosing && askedBy === "me")}
            onClick={() => {
              propose(choice ?? settings, () => {
                setChoice(null);
              });
            }}
          />
          <Button
            variant="outlined"
            disabled={sending}
            sx={{ minHeight: 56, flexShrink: 0 }}
            onClick={() => {
              clearError();
              setChoice(choosing ? null : settings);
            }}
          >
            {t(choosing ? "rematchCancel" : "rematchChoose")}
          </Button>
        </Stack>
      </Stack>
    </Stack>
  );
}
