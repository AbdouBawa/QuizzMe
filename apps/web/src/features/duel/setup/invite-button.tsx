"use client";

import { Button, Typography } from "@quizzme/ui";
import { useTranslations } from "next-intl";
import type { DuelSettings } from "@/features/duel/types";
import { Link } from "@/i18n/navigation";

/** Starts an online duel with the chosen difficulty. Only the flags quiz can be played online. */
export function InviteButton({ settings }: { settings: DuelSettings }) {
  const t = useTranslations("Setup");
  const label = t("inviteFriend");
  if (settings.quizId !== "flags") {
    return (
      <>
        <Button variant="outlined" size="large" disabled sx={{ minHeight: 56 }}>
          {label}
        </Button>
        <Typography variant="body2" color="text.secondary" sx={{ textAlign: "center" }}>
          {t("onlineFlagsOnly")}
        </Typography>
      </>
    );
  }
  return (
    <Button
      component={Link}
      href={`/invite?difficulty=${settings.difficulty}`}
      variant="outlined"
      size="large"
      sx={{ minHeight: 56 }}
    >
      {label}
    </Button>
  );
}
