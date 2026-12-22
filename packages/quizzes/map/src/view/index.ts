// View entry of the map quiz (browser only).
import { MAP_QUIZ_ID } from "../logic";
import { MapPreview } from "./map-preview";
import { MapQuestionPrompt } from "./map-question-prompt";
import { loadWorld } from "./world-geometry";

export { MapPreview } from "./map-preview";
export { isMapViewPrompt, type MapViewPrompt } from "./map-view-prompt";
export { MapQuestionPrompt, type MapQuestionPromptProps } from "./map-question-prompt";

/** Registry entry for the duel screens (T6 contract). */
export const mapView = {
  quizId: MAP_QUIZ_ID,
  Prompt: MapQuestionPrompt,
  Preview: MapPreview,
  preload: loadWorld,
} as const;
