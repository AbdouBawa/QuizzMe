"use client";

import { Box, Typography } from "@quizzme/ui";
import { useTranslations } from "next-intl";
import { getQuizEntry, QUIZ_IDS, type QuizId } from "@/quiz/registry";
import { tileSx } from "./tile-styles";

export interface QuizTilesProps {
  readonly value: string;
  readonly onChange: (quizId: QuizId) => void;
}

/** Big tappable tiles, one per quiz in the registry (2 per row on phones). */
export function QuizTiles({ value, onChange }: QuizTilesProps) {
  const quizzes = useTranslations("Quizzes");
  return (
    <Box sx={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 1.5 }}>
      {QUIZ_IDS.map((id) => {
        const { Preview } = getQuizEntry(id);
        const selected = id === value;
        return (
          <Box
            key={id}
            component="button"
            type="button"
            aria-pressed={selected}
            onClick={() => {
              onChange(id);
            }}
            sx={[
              tileSx(selected),
              {
                bgcolor: "background.paper",
                borderRadius: "28px 28px 28px 10px",
                p: 2,
                minHeight: { xs: 112, sm: 128 },
                display: "grid",
                justifyItems: "center",
                alignContent: "center",
                gap: 1.25,
              },
            ]}
          >
            {Preview ? <Preview /> : null}
            <Typography sx={{ fontWeight: 800, fontSize: "1.15rem" }}>{quizzes(id)}</Typography>
          </Box>
        );
      })}
    </Box>
  );
}
