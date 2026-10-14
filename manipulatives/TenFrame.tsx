/**
 * Ten-frame manipulative — the reference adapter. It builds the ten-frame
 * {@link Scene} ({@link buildTenFrameScene}), binds it with {@link useInteraction},
 * and plays it on the shared {@link Stage}: the child drags (or taps) berries into
 * the basket's ten cells. All gesture, keyboard and answer logic lives in the
 * runtime + stage; this component only supplies the story decor and the Done button.
 *
 * `testHarness` is kept for API compatibility with the earlier Pixi build (it forced
 * the DOM path); the stage is DOM/SVG only now, so it has no effect.
 */

import type { RendererProps } from "../player/kernel";
import { useInteraction } from "../interaction/useInteraction";
import { buildTenFrameScene } from "../scenes/tenFrameScene";
import { canvasSize, cellLayout, CELL, CELLS_PER_FRAME, GAP, PAD, ROWS } from "./layout";
import Stage from "../game/Stage";
import DoneButton from "../game/DoneButton";

export interface TenFrameProps extends RendererProps {
  /** Kept for API compatibility; the stage is always the DOM/SVG path. */
  testHarness?: boolean;
}

export default function TenFrame({
  activity,
  reducedMotion,
  calmMode,
  celebrating,
  onAnswer,
  onSceneEvent,
  cpaLevel,
}: TenFrameProps) {
  const level = cpaLevel ?? activity.cpa;
  const interaction = useInteraction(() => buildTenFrameScene(activity, level), onAnswer, {
    reducedMotion,
    calmMode,
    onEvent: onSceneEvent,
  });
  const frames = activity.type === "ten_frame_build" ? activity.frames : 1;
  const { width, height } = canvasSize(frames);

  return (
    <div data-testid="ten-frame">
      <Stage
        interaction={interaction}
        activity={activity}
        reducedMotion={reducedMotion}
        calmMode={calmMode}
        celebrating={celebrating}
        label="Berry basket with ten spaces, and berries to put in it"
        decor={
          <g>
            {/* one basket per ten-frame, so a teen number reads as "a full ten and some more" */}
            {Array.from({ length: frames }, (_, f) => {
              const top = cellLayout(f * CELLS_PER_FRAME).y - PAD / 2 - 2;
              return (
                <rect
                  key={f}
                  x={2}
                  y={top}
                  width={width - 4}
                  height={ROWS * CELL + (ROWS - 1) * GAP + PAD + 4}
                  rx={18}
                  fill="#c98b4b"
                  stroke="#6b4f1d"
                  strokeWidth={4}
                />
              );
            })}
          </g>
        }
        decorBounds={{ x: 0, y: 0, w: width, h: height }}
      />
      <DoneButton testId="tenframe-done" onClick={interaction.commit} disabled={celebrating} />
    </div>
  );
}
