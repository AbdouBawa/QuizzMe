import type { Answer } from "../model/answer";
import type { Question } from "../model/question";
import type { NameIndex } from "./name-index";

/**
 * Generic answer check. Choice: the picked id must be the solution and one of the options.
 * Text: the typed name must resolve (via the index) to exactly the solution.
 */
export function checkAnswer(question: Question, answer: Answer, names: NameIndex): boolean {
  if (answer.kind === "choice") {
    if (question.mode.kind !== "choice") return false;
    return (
      answer.itemId === question.itemId && (question.options?.includes(answer.itemId) ?? false)
    );
  }
  if (question.mode.kind !== "type") return false;
  return names.match(answer.text) === question.itemId;
}
