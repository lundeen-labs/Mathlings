/**
 * Make-ten — the basket starts with `addend` locked berries (dashed, lighter, not
 * movable); the child adds the complement. Same stage + runtime as the ten-frame;
 * the answer counts only the berries the child added (see makeTenScene).
 */

import type { RendererProps } from "../player/kernel";
import { useInteraction } from "../interaction/useInteraction";
import { buildMakeTenScene } from "../scenes/makeTenScene";
import { canvasSize } from "./layout";
import Stage from "../game/Stage";
import DoneButton from "../game/DoneButton";

export interface MakeTenProps extends RendererProps {
  /** Kept for API compatibility; the stage is always the DOM/SVG path. */
  testHarness?: boolean;
}

export default function MakeTen({
  activity,
  reducedMotion,
  calmMode,
  celebrating,
  onAnswer,
  onSceneEvent,
  cpaLevel,
}: MakeTenProps) {
  const level = cpaLevel ?? activity.cpa;
  const interaction = useInteraction(() => buildMakeTenScene(activity, level), onAnswer, {
    reducedMotion,
    calmMode,
    onEvent: onSceneEvent,
  });
  const { width, height } = canvasSize(1);

  return (
    <div data-testid="make-ten">
      <Stage
        interaction={interaction}
        activity={activity}
        reducedMotion={reducedMotion}
        calmMode={calmMode}
        celebrating={celebrating}
        label="Berry basket with ten spaces, some already filled, and berries to add"
        decor={<rect x={2} y={2} width={width - 4} height={height - 4} rx={18} fill="#c98b4b" stroke="#6b4f1d" strokeWidth={4} />}
        decorBounds={{ x: 0, y: 0, w: width, h: height }}
      />
      <DoneButton testId="maketen-done" onClick={interaction.commit} disabled={celebrating} />
    </div>
  );
}
