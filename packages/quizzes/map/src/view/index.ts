// View entry of the map quiz (browser only).
import { MAP_QUIZ_ID } from "../logic";
import { MapQuestionPrompt } from "./map-question-prompt";

export { MapQuestionPrompt, type MapQuestionPromptProps } from "./map-question-prompt";

/** Registry entry for the duel screens (T6 contract). */
export const mapView = { quizId: MAP_QUIZ_ID, Prompt: MapQuestionPrompt } as const;
