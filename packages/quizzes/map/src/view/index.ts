// View entry of the map quiz (browser only).
import { MAP_QUIZ_ID } from "../logic";
import { MapPreview } from "./map-preview";
import { MapQuestionPrompt } from "./map-question-prompt";

export { MapPreview } from "./map-preview";
export { MapQuestionPrompt, type MapQuestionPromptProps } from "./map-question-prompt";

/** Registry entry for the duel screens (T6 contract). */
export const mapView = {
  quizId: MAP_QUIZ_ID,
  Prompt: MapQuestionPrompt,
  Preview: MapPreview,
} as const;
