import type { PublicQuestion } from "@quizzme/quiz-core";
import { useMemo } from "react";
import { mapShapeKey, type MapPrompt } from "../logic";
import { mapColors } from "./map-colors";
import { useWorld } from "./use-world";
import type { MapShape } from "./world-geometry";
import { WORLD_SIZE } from "./world-geometry";
import { computeViewBox, ringRadius, toViewBoxAttribute, type ViewBox } from "./zoom";

export interface MapQuestionPromptProps {
  readonly question: PublicQuestion<MapPrompt>;
  /** Accessible name of the map image, e.g. "Highlighted country on the world map". */
  readonly label: string;
}

interface Focus {
  readonly viewBox: ViewBox;
  readonly ring: { readonly cx: number; readonly cy: number; readonly r: number } | null;
}

const WHOLE_WORLD: ViewBox = { x: 0, y: 0, ...WORLD_SIZE };

/** View box and ring around the largest shape of the target country. */
function focusOn(targets: readonly MapShape[]): Focus {
  const main = targets.reduce<MapShape | null>(
    (best, shape) => (best === null || shape.mainArea > best.mainArea ? shape : best),
    null,
  );
  if (main === null) return { viewBox: WHOLE_WORLD, ring: null };
  const viewBox = computeViewBox(main.mainBounds, WORLD_SIZE);
  const [[x0, y0], [x1, y1]] = main.mainBounds;
  return {
    viewBox,
    ring: { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, r: ringRadius(main.mainBounds, viewBox) },
  };
}

/** The world map, zoomed to the highlighted country of the question. */
export function MapQuestionPrompt({ question, label }: MapQuestionPromptProps) {
  const shapes = useWorld();
  const targetKey = mapShapeKey(question.prompt.countryId);
  const focus = useMemo(
    () => focusOn(shapes?.filter((shape) => shape.key === targetKey) ?? []),
    [shapes, targetKey],
  );
  const strokeWidth = focus.viewBox.width / 400;
  return (
    <svg
      role="img"
      aria-label={label}
      aria-busy={shapes === null}
      viewBox={toViewBoxAttribute(focus.viewBox)}
      preserveAspectRatio="xMidYMid meet"
      style={{ width: "100%", height: "auto", aspectRatio: "4 / 3", display: "block" }}
    >
      <rect {...focus.viewBox} fill={mapColors.sea} />
      {shapes?.map((shape, index) => (
        <path
          key={`${shape.key}-${String(index)}`}
          d={shape.d}
          fill={shape.key === targetKey ? mapColors.target : mapColors.land}
          stroke={mapColors.border}
          strokeWidth={strokeWidth}
        />
      ))}
      {focus.ring && (
        <circle {...focus.ring} fill="none" stroke={mapColors.ring} strokeWidth={strokeWidth * 3} />
      )}
    </svg>
  );
}
