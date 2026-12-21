// View entry of the capitals quiz (browser only).
import { CAPITALS_QUIZ_ID } from "../logic";
import { CapitalsPreview } from "./capitals-preview";
import { CapitalQuestionPrompt } from "./capital-question-prompt";

export { CapitalsPreview } from "./capitals-preview";
export { CapitalQuestionPrompt, type CapitalQuestionPromptProps } from "./capital-question-prompt";

/** Registry entry for the duel screens (T6 contract). */
export const capitalsView = {
  quizId: CAPITALS_QUIZ_ID,
  Prompt: CapitalQuestionPrompt,
  Preview: CapitalsPreview,
} as const;
