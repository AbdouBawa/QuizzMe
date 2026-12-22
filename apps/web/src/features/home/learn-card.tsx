"use client";

import { dueMistakes } from "@quizzme/quiz-core";
import { Box, ExpressiveShape, Typography } from "@quizzme/ui";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Link } from "@/i18n/navigation";
import { useProgress } from "@/progress/use-progress";
import { Icon } from "./icons";

/** Leads to the practice page and says how many mistakes are waiting there. */
export function LearnCard() {
  const t = useTranslations("Home");
  const { items } = useProgress();
  const [now] = useState(() => Date.now());
  const count = dueMistakes(items, now).length;
  return (
    <Box
      component={Link}
      href="/learn"
      sx={(theme) => ({
        display: "flex",
        alignItems: "center",
        gap: 2,
        p: { xs: 1.5, md: 2 },
        bgcolor: "secondary.light",
        color: "text.primary",
        textDecoration: "none",
        borderRadius: "28px 28px 28px 10px",
        "&:focus-visible": {
          outline: `3px solid ${theme.palette.secondary.main}`,
          outlineOffset: 3,
        },
      })}
    >
      <ExpressiveShape shape="clover" size={{ xs: 56, md: 72 }} bgcolor="background.paper">
        <Icon name="learn" size="46%" />
      </ExpressiveShape>
      <Box>
        <Typography
          component="h2"
          sx={{ fontWeight: 850, fontSize: "1.25rem", fontVariationSettings: '"wdth" 115' }}
        >
          {t("learn")}
        </Typography>
        <Typography>{count > 0 ? t("learnWaiting", { count }) : t("learnText")}</Typography>
      </Box>
    </Box>
  );
}
