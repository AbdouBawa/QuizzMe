import type { PublicQuestion } from "@quizzme/quiz-core";
import { useMemo } from "react";
import { focusOn } from "./focus";
import { mapColors } from "./map-colors";
import { targetShapeKey, type MapViewPrompt } from "./map-view-prompt";
import { useWorld } from "./use-world";
import { toViewBoxAttribute } from "./zoom";

export interface MapQuestionPromptProps {
  readonly question: PublicQuestion<MapViewPrompt>;
  /** Accessible name of the map image, e.g. "Highlighted country on the world map". */
  readonly label: string;
}

/** The world map, zoomed to the highlighted country of the question. */
export function MapQuestionPrompt({ question, label }: MapQuestionPromptProps) {
  const shapes = useWorld();
  const targetKey = targetShapeKey(question.prompt);
  const focus = useMemo(() => focusOn(shapes ?? [], targetKey), [shapes, targetKey]);
  const strokeWidth = focus.viewBox.width / 400;
  return (
    <svg
      role="img"
      aria-label={label}
      aria-busy={shapes === null}
      viewBox={toViewBoxAttribute(focus.viewBox)}
      preserveAspectRatio="xMidYMid meet"
      // Fills the room it gets; the map goes on beyond the view box, so there are no empty edges.
      style={{
        width: "100%",
        height: "100%",
        display: "block",
        background: mapColors.sea,
        border: `1px solid ${mapColors.border}`,
        borderRadius: 20,
      }}
    >
      {shapes?.map((shape, index) => (
        <path
          key={`${shape.key}-${String(index)}`}
          d={shape.d}
          fill={shape.key === targetKey ? mapColors.target : mapColors.land}
          stroke={shape.key === targetKey ? mapColors.target : mapColors.border}
          strokeWidth={strokeWidth}
        />
      ))}
      {focus.dot && <circle {...focus.dot} fill={mapColors.target} />}
      {focus.ring && (
        <circle {...focus.ring} fill="none" stroke={mapColors.ring} strokeWidth={strokeWidth * 3} />
      )}
    </svg>
  );
}
