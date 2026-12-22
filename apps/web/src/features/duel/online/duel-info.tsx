import { Typography } from "@quizzme/ui";
import { useTranslations } from "next-intl";
import type { DuelSettings } from "@/features/duel/types";

/** Which duel this is, e.g. "Karte · Mittel". */
export function DuelInfo({ quizId, difficulty }: DuelSettings) {
  const t = useTranslations("Online");
  const quizzes = useTranslations("Quizzes");
  const levels = useTranslations("Levels");
  return (
    <Typography component="span" sx={{ display: "block", fontWeight: 800, fontSize: "1.15rem" }}>
      {t("duelInfo", { quiz: quizzes(quizId), level: levels(difficulty) })}
    </Typography>
  );
}
