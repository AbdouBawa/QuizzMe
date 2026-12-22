import type { PublicQuestion } from "@quizzme/quiz-core";
import { mapColors, useWorldAtlas } from "@quizzme/ui/world-map";
import { CityMap } from "./city-map";
import { targetPoint, type CityViewPrompt } from "./city-view-prompt";
import type { ZoomLabels } from "./zoom-buttons";

export interface CityQuestionPromptProps {
  readonly question: PublicQuestion<CityViewPrompt>;
  readonly label: string;
  readonly solutionLabel?: string | null;
  readonly zoomLabels: ZoomLabels;
}

/** The world map around the marked city of the question. */
export function CityQuestionPrompt(props: CityQuestionPromptProps) {
  const atlas = useWorldAtlas();
  const target = targetPoint(props.question.prompt);
  if (atlas === null || target === undefined) {
    return (
      <svg
        role="img"
        aria-label={props.label}
        aria-busy
        style={{ width: "100%", height: "100%", borderRadius: 20, background: mapColors.sea }}
      />
    );
  }
  return (
    <CityMap
      // A new question starts from its own crop again.
      key={`${String(target.lon)},${String(target.lat)}`}
      atlas={atlas}
      target={target}
      label={props.label}
      solutionLabel={props.solutionLabel ?? null}
      zoomLabels={props.zoomLabels}
    />
  );
}
