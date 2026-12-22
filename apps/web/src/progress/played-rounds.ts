import type { Answer } from "@quizzme/quiz-core";
import type { QuizEntry } from "@/quiz/registry";
import type { RecordedAnswer } from "./progress-store";

/** What learning needs to know about a closed duel round. */
export interface PlayedRound {
  readonly index: number;
  readonly itemId: string;
  readonly me: { readonly answer: Answer; readonly correct: boolean } | null;
  readonly hints: { readonly me: boolean };
}

/** The item an answer stands for; null if the typed text is no item's name. */
export function answeredItem(entry: QuizEntry, answer: Answer, locale: string): string | null {
  if (answer.kind === "choice") return answer.itemId;
  const [hit] = entry.search(answer.text, locale, 1);
  return hit?.label === answer.text ? hit.id : null;
}

/**
 * Time running out means "not known", but more missed rounds in a row than this mean that the
 * player was away (e.g. the page was reloaded after an hour). Those rounds teach nothing.
 */
const MAX_UNANSWERED_IN_ROW = 2;

export interface PlayedDuel {
  readonly entry: QuizEntry;
  /** Identifies the duel, so its rounds count only once. */
  readonly duelKey: string;
  readonly rounds: readonly PlayedRound[];
  /** Somebody gave up, so the last round may have been cut off before the player answered. */
  readonly forfeited: boolean;
  readonly locale: string;
  readonly at: number;
}

/** Turns the rounds of a duel into answers to learn from. */
export function toRecordedAnswers(duel: PlayedDuel): RecordedAnswer[] {
  const { entry, duelKey, forfeited, locale, at } = duel;
  const cutOff = forfeited && duel.rounds.at(-1)?.me === null;
  const rounds = cutOff ? duel.rounds.slice(0, -1) : duel.rounds;
  let unanswered = 0;
  return rounds.flatMap(({ index, itemId, me, hints }) => {
    unanswered = me === null ? unanswered + 1 : 0;
    if (unanswered > MAX_UNANSWERED_IN_ROW) return [];
    const correct = me?.correct ?? false;
    const pickedId = me === null || correct ? null : answeredItem(entry, me.answer, locale);
    const quizId = entry.definition.id;
    const key = `${duelKey}:${String(index)}`;
    return [{ key, quizId, itemId, correct, helped: hints.me, pickedId, at }];
  });
}
