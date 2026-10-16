/**
 * Ten-frame manipulative — the reference adapter. It builds the ten-frame
 * {@link Scene} ({@link buildTenFrameScene}), binds it with {@link useInteraction},
 * and plays it on the shared {@link Stage}: the child drags (or taps) berries into
 * the basket's ten cells. All gesture, keyboard and answer logic lives in the
 * runtime + stage; this component only supplies the decor and the Done button.
 *
 * CPA tiers (from `cpaLevel`, else the authored `activity.cpa`):
 *   concrete  — berries into a basket;
 *   pictorial — the same cells and moves drawn as dots in an ink-outlined frame;
 *   abstract  — the sentence only ("5 + 2 = ?") on the {@link AbstractPad}.
 * The board is keyed on the tier, so a tier change (progression, a fallback after
 * misses, "Show me with blocks") builds a fresh scene at the new tier.
 *
 * `testHarness` is kept for API compatibility with the earlier Pixi build (it forced
 * the DOM path); the stage is DOM/SVG only now, so it has no effect.
 */

import type { RendererProps } from "../player/kernel";
import { useInteraction } from "../interaction/useInteraction";
import { buildTenFrameScene } from "../scenes/tenFrameScene";
import type { SceneTier } from "../scenes/tier";
import { canvasSize, cellLayout, CELL, CELLS_PER_FRAME, GAP, PAD, ROWS } from "./layout";
import Stage from "../game/Stage";
import DoneButton from "../game/DoneButton";
import AbstractPad from "./AbstractPad";

export interface TenFrameProps extends RendererProps {
  /** Kept for API compatibility; the stage is always the DOM/SVG path. */
  testHarness?: boolean;
}

export default function TenFrame(props: TenFrameProps) {
  const level = props.cpaLevel ?? props.activity.cpa;
  return (
    <div data-testid="ten-frame" data-tier={level}>
      {level === "abstract" ? <AbstractPad {...props} /> : <TenFrameBoard key={level} {...props} tier={level} />}
    </div>
  );
}

function TenFrameBoard({
  activity,
  reducedMotion,
  calmMode,
  celebrating,
  onAnswer,
  onSceneEvent,
  hintHighlight,
  tier,
}: TenFrameProps & { tier: SceneTier }) {
  const interaction = useInteraction(() => buildTenFrameScene(activity, tier), onAnswer, {
    reducedMotion,
    calmMode,
    onEvent: onSceneEvent,
  });
  const frames = activity.type === "ten_frame_build" ? activity.frames : 1;
  const { width, height } = canvasSize(frames);
  const pictorial = tier === "pictorial";

  return (
    <>
      <Stage
        interaction={interaction}
        activity={activity}
        reducedMotion={reducedMotion}
        calmMode={calmMode}
        celebrating={celebrating}
        tier={tier}
        hintHighlight={hintHighlight}
        label={
          pictorial
            ? "Ten-frame with ten spaces, and dots to put in it"
            : "Berry basket with ten spaces, and berries to put in it"
        }
        decor={
          <g>
            {/* one frame per ten, so a teen number reads as "a full ten and some more" */}
            {Array.from({ length: frames }, (_, f) => {
              const top = cellLayout(f * CELLS_PER_FRAME).y - PAD / 2 - 2;
              return (
                <rect
                  key={f}
                  x={2}
                  y={top}
                  width={width - 4}
                  height={ROWS * CELL + (ROWS - 1) * GAP + PAD + 4}
                  rx={pictorial ? 6 : 18}
                  fill={pictorial ? "#ffffff" : "#c98b4b"}
                  stroke={pictorial ? "#1f2937" : "#6b4f1d"}
                  strokeWidth={pictorial ? 2.5 : 4}
                />
              );
            })}
          </g>
        }
        decorBounds={{ x: 0, y: 0, w: width, h: height }}
      />
      <DoneButton testId="tenframe-done" onClick={interaction.commit} disabled={celebrating} />
    </>
  );
}
