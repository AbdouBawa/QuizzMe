"use client";

import { Box, Button } from "@quizzme/ui";
import { useLocale } from "next-intl";
import type { QuizEntry } from "@/features/duel/registry";

export interface ChoiceOptionsProps {
  readonly entry: QuizEntry;
  readonly options: readonly string[];
  /** The own pick, if any. */
  readonly picked: string | null;
  /** Known only when correctness may be shown (bot mode, or after the round closed). */
  readonly solutionId: string | null;
  readonly disabled: boolean;
  /** Wrong options taken away by a hint. */
  readonly removed: readonly string[];
  readonly onPick: (itemId: string) => void;
}

type Look = "removed" | "idle" | "locked" | "right" | "wrong" | "solution" | "muted";

function lookOf(id: string, picked: string | null, solutionId: string | null): Look {
  if (solutionId !== null) {
    if (id === solutionId) return id === picked ? "right" : "solution";
    if (id === picked) return "wrong";
    return "muted";
  }
  if (picked === null) return "idle";
  return id === picked ? "locked" : "muted";
}

const SHAKE = {
  "@keyframes quizzme-shake": {
    "0%, 100%": { transform: "translateX(0)" },
    "20%, 60%": { transform: "translateX(-6px)" },
    "40%, 80%": { transform: "translateX(6px)" },
  },
  animation: "quizzme-shake 360ms ease-in-out",
  "@media (prefers-reduced-motion: reduce)": { animation: "none" },
} as const;

const LOOK_PROPS = {
  removed: {
    variant: "outlined",
    color: "primary",
    sx: { opacity: 0.4, textDecoration: "line-through" },
  },
  idle: { variant: "outlined", color: "primary", sx: { bgcolor: "background.paper" } },
  locked: { variant: "contained", color: "primary", sx: {} },
  right: { variant: "contained", color: "success", sx: {} },
  wrong: { variant: "contained", color: "error", sx: SHAKE },
  solution: { variant: "outlined", color: "success", sx: { borderWidth: 3, fontWeight: 800 } },
  muted: { variant: "outlined", color: "primary", sx: { opacity: 0.55 } },
} as const;

/** Answer buttons; 4 options as 2×2, 6 options as 2×3 on phones and 3×2 on wider screens. */
export function ChoiceOptions(props: ChoiceOptionsProps) {
  const locale = useLocale();
  const { entry, options, picked, solutionId } = props;
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: {
          xs: "repeat(2, minmax(0, 1fr))",
          sm: options.length > 4 ? "repeat(3, minmax(0, 1fr))" : "repeat(2, minmax(0, 1fr))",
        },
        gap: { xs: 1, sm: 1.25 },
      }}
    >
      {options.map((id) => {
        const removed = props.removed.includes(id);
        const look = removed ? "removed" : lookOf(id, picked, solutionId);
        const { variant, color, sx } = LOOK_PROPS[look];
        return (
          <Button
            key={id}
            variant={variant}
            color={color}
            aria-pressed={id === picked}
            disabled={removed}
            aria-disabled={props.disabled}
            data-look={look}
            onClick={() => {
              if (!props.disabled) props.onPick(id);
            }}
            sx={{
              minHeight: { xs: 48, sm: 56 },
              fontSize: "1rem",
              lineHeight: 1.2,
              px: 1.5,
              borderWidth: 2,
              overflowWrap: "anywhere",
              pointerEvents: props.disabled ? "none" : undefined,
              ...sx,
            }}
          >
            {entry.itemLabel(id, locale)}
          </Button>
        );
      })}
    </Box>
  );
}
