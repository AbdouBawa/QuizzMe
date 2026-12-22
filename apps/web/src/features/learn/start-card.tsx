"use client";

import { Box, Button, Stack, Typography } from "@quizzme/ui";
import { useTranslations } from "next-intl";
import type { PracticeKind } from "./practice-plan";

export interface StartCardProps {
  /** Mistakes to practise now. */
  readonly due: number;
  /** Mistakes that are not learned yet, due or not. */
  readonly open: number;
  /** Items that were never asked. */
  readonly unseen: number;
  readonly onStart: (kind: PracticeKind) => void;
}

function useStatus({ due, open, unseen }: StartCardProps) {
  const t = useTranslations("Learn");
  if (due > 0) return { title: t("waiting", { count: due }), text: t("howItWorks") };
  if (open > 0) return { title: t("nothingDue"), text: t("nothingDueText", { count: open }) };
  return { title: t("noMistakes"), text: t(unseen > 0 ? "noMistakesText" : "allSeenText") };
}

/** The big card: how many mistakes wait, and the two ways to practise. */
export function StartCard(props: StartCardProps) {
  const t = useTranslations("Learn");
  const { due, open, unseen, onStart } = props;
  const { title, text } = useStatus(props);
  return (
    <Box
      component="section"
      sx={{
        bgcolor: "primary.main",
        color: "background.paper",
        borderRadius: "36px 36px 36px 12px",
        p: { xs: 2.5, sm: 4 },
      }}
    >
      <Stack spacing={1.5}>
        <Typography
          component="h2"
          sx={{ color: "primary.contrastText", fontSize: "1.75rem", fontWeight: 850 }}
        >
          {title}
        </Typography>
        <Typography>{text}</Typography>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={1.25}>
          {open > 0 ? (
            <Button
              variant="contained"
              color="info"
              size="large"
              sx={{ minHeight: 56, fontWeight: 800 }}
              onClick={() => {
                onStart("mistakes");
              }}
            >
              {due > 0 ? t("practiseMistakes") : t("practiseAhead")}
            </Button>
          ) : null}
          {unseen > 0 || open === 0 ? (
            <Button
              variant={open > 0 ? "outlined" : "contained"}
              color="info"
              size="large"
              sx={{ minHeight: 56, fontWeight: 800 }}
              onClick={() => {
                onStart("new");
              }}
            >
              {t(unseen > 0 ? "learnNew" : "refresh")}
            </Button>
          ) : null}
        </Stack>
      </Stack>
    </Box>
  );
}
