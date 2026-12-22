// View entry of the city quiz (browser only).
import { loadWorldAtlas } from "@quizzme/ui/world-map";

export { CitiesPreview } from "./cities-preview";
export { CityQuestionPrompt, type CityQuestionPromptProps } from "./city-question-prompt";
export { isCityViewPrompt, type CityViewPrompt } from "./city-view-prompt";
export type { ZoomLabels } from "./zoom-buttons";

/** Starts loading the map, so the first question shows at once. */
export const preloadCityMap = loadWorldAtlas;
