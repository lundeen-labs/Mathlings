/**
 * Number line — Pip's frog friend sits on a lily pad on a floating log; the child
 * drags it along the log to the target number (the marker is axis-constrained and
 * clicks onto the nearest pad). Plays on the shared {@link Stage}.
 */

import type { RendererProps } from "../player/kernel";
import { useInteraction } from "../interaction/useInteraction";
import { buildNumberLineScene } from "../scenes/numberLineScene";
import { asNumberLine, canvasSize, tickX, AXIS_Y } from "./numberLineLayout";
import Stage from "../game/Stage";
import DoneButton from "../game/DoneButton";

export interface NumberLineProps extends RendererProps {
  /** Kept for API compatibility; the stage is always the DOM/SVG path. */
  testHarness?: boolean;
}

export default function NumberLine({
  activity,
  reducedMotion,
  calmMode,
  celebrating,
  onAnswer,
  onSceneEvent,
  cpaLevel,
}: NumberLineProps) {
  const level = cpaLevel ?? activity.cpa;
  const interaction = useInteraction(() => buildNumberLineScene(activity, level), onAnswer, {
    reducedMotion,
    calmMode,
    onEvent: onSceneEvent,
  });
  const { max } = asNumberLine(activity);
  const { width, height } = canvasSize(max);
  const x0 = tickX(0) - 26;
  const x1 = tickX(max) + 26;

  return (
    <div data-testid="number-line">
      <Stage
        interaction={interaction}
        activity={activity}
        reducedMotion={reducedMotion}
        calmMode={calmMode}
        celebrating={celebrating}
        label={`Log with lily pads numbered 0 to ${max}, and a frog to move`}
        snapCaption={(snap) => snap.id.replace(/^tick-/, "")}
        decor={
          <g>
            <rect x={0} y={AXIS_Y - 40} width={width} height={height - AXIS_Y + 40} rx={14} fill="#cfe9f7" />
            <rect x={x0} y={AXIS_Y + 6} width={x1 - x0} height={16} rx={8} fill="#a0703f" stroke="#5c3d1e" strokeWidth={3} />
          </g>
        }
        decorBounds={{ x: 0, y: AXIS_Y - 40, w: width, h: height - AXIS_Y + 40 }}
      />
      <DoneButton testId="numberline-done" onClick={interaction.commit} disabled={celebrating} />
    </div>
  );
}
