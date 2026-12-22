"use client";

import { Button } from "@quizzme/ui";
import { useTranslations } from "next-intl";

export interface RematchButtonProps {
  /** Default: "rematch". */
  readonly label?: string | undefined;
  /** Already pressed: does nothing, but keeps the keyboard focus. */
  readonly waiting?: boolean;
  readonly onClick: () => void;
}

/** The main action after a duel. */
export function RematchButton({ label, waiting = false, onClick }: RematchButtonProps) {
  const t = useTranslations("Result");
  return (
    <Button
      variant="contained"
      fullWidth
      aria-disabled={waiting}
      onClick={waiting ? undefined : onClick}
      sx={{
        minHeight: 60,
        fontWeight: 850,
        fontSize: "1.15rem",
        ...(waiting && { opacity: 0.5, pointerEvents: "none" }),
      }}
    >
      {label ?? t("rematch")}
    </Button>
  );
}
