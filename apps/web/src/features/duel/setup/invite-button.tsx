"use client";

import { Button } from "@quizzme/ui";
import { useTranslations } from "next-intl";
import type { DuelSettings } from "@/features/duel/types";
import { Link } from "@/i18n/navigation";

/** Starts an online duel with the chosen quiz and difficulty. */
export function InviteButton({ settings }: { settings: DuelSettings }) {
  const t = useTranslations("Setup");
  return (
    <Button
      component={Link}
      href={`/invite?quiz=${settings.quizId}&difficulty=${settings.difficulty}`}
      variant="outlined"
      size="large"
      sx={{ minHeight: 56 }}
    >
      {t("inviteFriend")}
    </Button>
  );
}
