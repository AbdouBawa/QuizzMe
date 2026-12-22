"use client";

import { Box, Paper, Typography } from "@quizzme/ui";
import { useLocale, useTranslations } from "next-intl";
import { ItemPicture } from "@/quiz/item-picture";
import type { QuizEntry } from "@/quiz/registry";

interface SideProps {
  readonly entry: QuizEntry;
  readonly itemId: string;
  readonly caption: string;
  readonly color: "success.main" | "error.main";
}

function Side({ entry, itemId, caption, color }: SideProps) {
  const locale = useLocale();
  const exists = entry.definition.items.some((item) => item.id === itemId);
  return (
    <Paper
      elevation={0}
      sx={{
        minHeight: 0,
        p: 1.5,
        display: "grid",
        gridTemplateRows: "minmax(0, 1fr) auto",
        gridTemplateColumns: "minmax(0, 1fr)",
        gap: 1,
        borderRadius: "28px 28px 28px 12px",
        border: "3px solid",
        borderColor: color,
        textAlign: "center",
      }}
    >
      {exists ? <ItemPicture entry={entry} itemId={itemId} /> : <Box />}
      <Box>
        <Typography variant="caption" sx={{ color, fontWeight: 800 }}>
          {caption}
        </Typography>
        <Typography sx={{ fontWeight: 800, overflowWrap: "anywhere" }}>
          {entry.itemLabel(itemId, locale)}
        </Typography>
      </Box>
    </Paper>
  );
}

export interface ComparisonProps {
  readonly entry: QuizEntry;
  readonly solutionId: string;
  readonly pickedId: string;
}

/** The right item and the wrong pick next to each other, so the difference stands out. */
export function Comparison({ entry, solutionId, pickedId }: ComparisonProps) {
  const t = useTranslations("Learn");
  return (
    <Box
      sx={{
        minHeight: 0,
        display: "grid",
        gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
        gridTemplateRows: "minmax(0, 1fr)",
        gap: 1.25,
      }}
    >
      <Side entry={entry} itemId={solutionId} caption={t("solution")} color="success.main" />
      <Side entry={entry} itemId={pickedId} caption={t("yourPick")} color="error.main" />
    </Box>
  );
}
