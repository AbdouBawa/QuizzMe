"use client";

import type { PracticeSession } from "@quizzme/quiz-core";
import { Box, Button, Container, Paper, Stack, Typography } from "@quizzme/ui";
import { useLocale, useTranslations } from "next-intl";
import type { QuizEntry } from "@/quiz/registry";
import { FocusedHeading } from "./focused-heading";

export interface PracticeSummaryProps {
  readonly entry: QuizEntry;
  readonly session: PracticeSession;
  readonly onDone: () => void;
}

/** End of a session: how much was known at the first try, and what comes back. */
export function PracticeSummary({ entry, session, onDone }: PracticeSummaryProps) {
  const t = useTranslations("Learn");
  const locale = useLocale();
  const missed = Object.keys(session.missed);
  const { total } = session;
  return (
    <Container component="main" maxWidth="sm" sx={{ py: 3 }}>
      <Stack spacing={2.5}>
        <Box
          sx={{
            bgcolor: "primary.main",
            color: "primary.contrastText",
            borderRadius: "48px 48px 48px 16px",
            p: 3,
            textAlign: "center",
          }}
        >
          <FocusedHeading variant="h1" sx={{ fontSize: "2.5rem", outline: "none" }}>
            {t("done")}
          </FocusedHeading>
          <Typography sx={{ fontSize: "1.25rem", fontWeight: 700 }}>
            {t("firstTry", { correct: total - missed.length, total })}
          </Typography>
        </Box>
        <Paper elevation={0} sx={{ p: 2, display: "grid", gap: 0.75 }}>
          <Typography variant="subtitle2" component="h2" color="text.secondary">
            {missed.length > 0 ? t("stillOpen") : t("allKnown")}
          </Typography>
          {missed.map((itemId) => (
            <Typography key={itemId}>{entry.itemLabel(itemId, locale)}</Typography>
          ))}
        </Paper>
        <Button variant="contained" onClick={onDone} sx={{ minHeight: 56, fontWeight: 800 }}>
          {t("toOverview")}
        </Button>
      </Stack>
    </Container>
  );
}
