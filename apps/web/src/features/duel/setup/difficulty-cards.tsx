"use client";

import { LEVELS } from "@quizzme/quiz-core";
import { Box, Typography } from "@quizzme/ui";
import { useTranslations } from "next-intl";
import type { DifficultyId } from "@/features/duel/types";
import { tileSx } from "./tile-styles";

const CARD_STYLE: Readonly<Record<DifficultyId, { bgcolor: string; color: string }>> = {
  easy: { bgcolor: "secondary.light", color: "text.primary" },
  medium: { bgcolor: "warning.main", color: "text.primary" },
  hard: { bgcolor: "error.light", color: "text.primary" },
};

const HINT_KEYS = { easy: "easyHint", medium: "mediumHint", hard: "hardHint" } as const;

/** Small picture of the answer mode: 4 dots, 6 dots or a keyboard. */
function ModeIcon({ difficulty }: { difficulty: DifficultyId }) {
  if (difficulty === "hard") {
    return (
      <svg width="40" height="28" viewBox="0 0 40 28" aria-hidden="true">
        <rect
          x="1"
          y="1"
          width="38"
          height="26"
          rx="5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
        />
        {[0, 1, 2, 3, 4].map((i) => (
          <rect key={i} x={6 + i * 6} y="7" width="4" height="4" rx="1" fill="currentColor" />
        ))}
        <rect x="10" y="17" width="20" height="4" rx="1.5" fill="currentColor" />
      </svg>
    );
  }
  const count = difficulty === "easy" ? 4 : 6;
  return (
    <Box
      aria-hidden
      sx={{
        display: "grid",
        gridTemplateColumns: `repeat(${count === 4 ? "2" : "3"}, 10px)`,
        gap: "5px",
        height: 28,
        alignContent: "center",
      }}
    >
      {Array.from({ length: count }, (_, i) => (
        <Box key={i} sx={{ width: 10, height: 10, borderRadius: "50%", bgcolor: "currentColor" }} />
      ))}
    </Box>
  );
}

export interface DifficultyCardsProps {
  readonly value: DifficultyId;
  readonly onChange: (difficulty: DifficultyId) => void;
}

/** Three big coloured cards: Leicht, Mittel, Schwer. */
export function DifficultyCards({ value, onChange }: DifficultyCardsProps) {
  const t = useTranslations("Setup");
  const levels = useTranslations("Levels");
  return (
    <Box sx={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 1.25 }}>
      {LEVELS.map((level) => (
        <Box
          key={level}
          component="button"
          type="button"
          aria-pressed={level === value}
          onClick={() => {
            onChange(level);
          }}
          sx={[
            tileSx(level === value),
            {
              ...CARD_STYLE[level],
              borderRadius: "24px 24px 24px 8px",
              px: 1,
              py: 2,
              display: "grid",
              justifyItems: "center",
              gap: 1,
              textAlign: "center",
            },
          ]}
        >
          <ModeIcon difficulty={level} />
          <Typography sx={{ fontWeight: 850, fontSize: "1.1rem" }}>{levels(level)}</Typography>
          <Typography variant="body2" sx={{ lineHeight: 1.2 }}>
            {t(HINT_KEYS[level])}
          </Typography>
        </Box>
      ))}
    </Box>
  );
}
