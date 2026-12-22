"use client";

import { useLocale } from "next-intl";
import { useEffect } from "react";
import type { QuizEntry } from "@/quiz/registry";
import { toRecordedAnswers, type PlayedDuel } from "./played-rounds";
import { recordAnswers } from "./progress-store";

/** Learns from the closed rounds of a duel. Showing the same duel again changes nothing. */
export function useRecordRounds(
  entry: QuizEntry,
  duelKey: string,
  rounds: PlayedDuel["rounds"],
  forfeited: boolean,
): void {
  const locale = useLocale();
  useEffect(() => {
    recordAnswers(toRecordedAnswers({ entry, duelKey, rounds, forfeited, locale, at: Date.now() }));
  }, [entry, duelKey, rounds, forfeited, locale]);
}
