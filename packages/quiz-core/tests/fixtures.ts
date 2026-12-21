import type { Level } from "../src/model/level";
import type { QuestionConfig, QuizItem } from "../src/model/quiz-definition";
import { DEFAULT_ANSWER_MODES } from "../src/model/answer";
import { DEFAULT_MIX } from "../src/model/level";

/** n items per level with ids like "easy-3". */
export function makeItems(counts: Readonly<Record<Level, number>>): QuizItem[] {
  return (Object.keys(counts) as Level[]).flatMap((level) =>
    Array.from({ length: counts[level] }, (_, i) => ({ id: `${level}-${String(i)}`, level })),
  );
}

export const CONFIG: QuestionConfig = {
  count: 10,
  mix: DEFAULT_MIX,
  answerModes: DEFAULT_ANSWER_MODES,
};

/** Opaque prompt token that does not contain the item id. */
export const tokenPrompt = (item: QuizItem) => ({ token: `t${String(item.id.length * 7919)}` });
