"use client";

import { useLocale } from "next-intl";
import { useEffect } from "react";
import type { QuizEntry } from "@/quiz/registry";
import { toRecordedAnswers, type PlayedRound } from "./played-rounds";
import { recordAnswers } from "./progress-store";

/** Learns from the closed rounds of a duel. Showing the same duel again changes nothing. */
export function useRecordRounds(
  entry: QuizEntry,
  duelKey: string,
  rounds: readonly PlayedRound[],
): void {
  const locale = useLocale();
  useEffect(() => {
    recordAnswers(toRecordedAnswers({ entry, duelKey, rounds, locale, at: Date.now() }));
  }, [entry, duelKey, rounds, locale]);
}
