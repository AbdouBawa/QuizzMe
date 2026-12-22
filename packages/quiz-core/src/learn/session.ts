/** A practice session: every item comes back until it was answered correctly once. */
export interface PracticeSession {
  /** Items still to answer, the current one first. */
  readonly queue: readonly string[];
  readonly total: number;
  /** Missed items → what was answered last instead (null: no answer). */
  readonly missed: Readonly<Record<string, string | null>>;
  /** Questions answered so far, repeats included. */
  readonly answered: number;
}

/** A missed item comes back after this many other questions (or at the end). */
const REPEAT_AFTER = 3;

export function startPractice(itemIds: readonly string[]): PracticeSession {
  return { queue: itemIds, total: itemIds.length, missed: {}, answered: 0 };
}

/** Only the first try shows what is known: repeats follow right after seeing the solution. */
export function isFirstTry(session: PracticeSession, itemId: string): boolean {
  return !Object.hasOwn(session.missed, itemId);
}

/** Moves on after the current item was answered. */
export function answerPractice(
  session: PracticeSession,
  { correct, pickedId }: { readonly correct: boolean; readonly pickedId: string | null },
): PracticeSession {
  const [current, ...rest] = session.queue;
  if (current === undefined) return session;
  const answered = session.answered + 1;
  if (correct) return { ...session, queue: rest, answered };
  return {
    ...session,
    answered,
    queue: rest.toSpliced(REPEAT_AFTER, 0, current),
    missed: { ...session.missed, [current]: pickedId },
  };
}
