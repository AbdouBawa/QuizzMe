"use client";

import { createSeededRng } from "@quizzme/quiz-core";
import { useLocale, useTranslations } from "next-intl";
import { useMemo } from "react";
import type { QuizEntry } from "@/quiz/registry";

/** The picture of one item (flag, place on the map, ...). It fills the room it gets. */
export function ItemPicture({
  entry,
  itemId,
  solutionLabel = null,
}: {
  entry: QuizEntry;
  itemId: string;
  solutionLabel?: string | null;
}) {
  const texts = useTranslations(entry.messages);
  const locale = useLocale();
  const question = useMemo(
    () => entry.definition.buildQuestion({ itemId, mode: { kind: "type" } }, createSeededRng(0)),
    [entry, itemId],
  );
  const { Prompt } = entry;
  return (
    <Prompt
      question={question}
      label={entry.promptLabel(question, locale, texts("promptLabel"))}
      solutionLabel={solutionLabel}
    />
  );
}
