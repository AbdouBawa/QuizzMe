// View entry of the capitals quiz (browser only).
import { CAPITALS_QUIZ_ID } from "../logic";
import { CapitalQuestionPrompt } from "./capital-question-prompt";

export { CapitalQuestionPrompt, type CapitalQuestionPromptProps } from "./capital-question-prompt";

/** Registry entry for the duel screens (T6 contract). */
export const capitalsView = { quizId: CAPITALS_QUIZ_ID, Prompt: CapitalQuestionPrompt } as const;
