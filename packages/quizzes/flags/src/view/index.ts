// View entry of the flags quiz (browser only).
import { FLAGS_QUIZ_ID } from "../logic/flags-quiz";
import { FlagPrompt } from "./flag-prompt";
import { FlagsPreview } from "./flags-preview";

export { FlagsPreview } from "./flags-preview";
export {
  FlagPrompt,
  isFlagViewPrompt,
  type FlagPromptProps,
  type FlagViewPrompt,
} from "./flag-prompt";

export const FLAGS_VIEW_QUIZ_ID = FLAGS_QUIZ_ID;

/** How the flags quiz is shown: the prompt of one question and a small preview for the setup. */
export const flagsView = {
  quizId: FLAGS_VIEW_QUIZ_ID,
  Prompt: FlagPrompt,
  Preview: FlagsPreview,
} as const;
