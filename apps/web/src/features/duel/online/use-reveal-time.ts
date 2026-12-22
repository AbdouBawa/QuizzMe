import { DUEL_CONFIG, type RoundStatus } from "@quizzme/quiz-core";
import { useState } from "react";
import { timeLeft } from "./server-clock";

export interface RevealSource {
  readonly round: { readonly index: number; readonly status: RoundStatus } | null;
  readonly nextStartsAt: number | null;
}

/**
 * Time until the next round, fixed when the solution appears: the "next" button restarts its
 * animation whenever this value changes. After the last round the full pause is used.
 */
export function useRevealTime(game: RevealSource, now: number): number {
  const { revealMs } = DUEL_CONFIG;
  const [fixed, setFixed] = useState<{ index: number; left: number } | null>(null);
  const { round, nextStartsAt } = game;
  if (round?.status === "closed" && fixed?.index !== round.index) {
    const left = timeLeft(nextStartsAt ?? now + revealMs, now, revealMs);
    setFixed({ index: round.index, left });
  }
  return fixed?.left ?? revealMs;
}
