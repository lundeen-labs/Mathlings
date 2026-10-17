/**
 * Number line: Rhythm the Frog sits on a lily pad on a floating log over the pond; the
 * child drags him along the log to the target number (the marker is axis-constrained
 * and he hops onto the nearest pad, one ballistic hop per pad). Plays on the shared
 * {@link Stage}.
 *
 * CPA tiers (from `cpaLevel`, else the authored `activity.cpa`):
 *   concrete  — Rhythm on lily pads along a log over water;
 *   pictorial — a plain line with tick marks and a plain marker, the same moves,
 *               and one hop arc per number drawn from `start` to wherever the
 *               marker sits (see {@link hopArcs}), so the jump is drawn as it is made;
 *   abstract  — the sentence only ("3 + 4 = ?") on the {@link AbstractPad}.
 * The board is keyed on the tier, so a tier change builds a fresh scene.
 */

import type { RendererProps } from "../player/kernel";
import { useInteraction } from "../interaction/useInteraction";
import { buildNumberLineScene } from "../scenes/numberLineScene";
import type { SceneTier } from "../scenes/tier";
import type { Scene } from "../interaction/scene";
import { asNumberLine, canvasSize, tickX, AXIS_Y } from "./numberLineLayout";
import Stage from "../game/Stage";
import DoneButton from "../game/DoneButton";
import AbstractPad from "./AbstractPad";
import { PondLog } from "../game/boards";
import { PALETTE } from "../game/palette";

const INK = PALETTE.ink;
/** Height of a hop arc's peak above the axis (scene px). */
const HOP_RISE = 34;

export interface NumberLineProps extends RendererProps {
  /** Kept for API compatibility; the stage is always the DOM/SVG path. */
  testHarness?: boolean;
}

/**
 * The tick the marker stands on: its snap when it is set down, else (mid-drag, when
 * it has been lifted off its snap) the tick nearest to where it is, so the drawn
 * hops follow the hand instead of vanishing while the marker is carried.
 */
export function markerTick(scene: Scene, start: number): number {
  const m = scene.entities.get("marker");
  if (m === undefined) return start;
  const occupied = m.occupies !== null ? /^tick-(\d+)$/.exec(m.occupies) : null;
  if (occupied !== null) return Number(occupied[1]);
  return Math.max(0, Math.round((m.pos.x - tickX(0)) / (tickX(1) - tickX(0))));
}

/** One unit hop per number from `start` to `at`, as [from, to] tick pairs. */
export function hopArcs(start: number, at: number): Array<[number, number]> {
  const dir = at >= start ? 1 : -1;
  const hops: Array<[number, number]> = [];
  for (let n = start; n !== at; n += dir) hops.push([n, n + dir]);
  return hops;
}

export default function NumberLine(props: NumberLineProps) {
  const level = props.cpaLevel ?? props.activity.cpa;
  return (
    <div data-testid="number-line" data-tier={level}>
      {level === "abstract" ? (
        <AbstractPad {...props} />
      ) : (
        <NumberLineBoard key={level} {...props} tier={level} />
      )}
    </div>
  );
}

function NumberLineBoard({
  activity,
  reducedMotion,
  calmMode,
  celebrating,
  onUntouchedDone,
  bigCelebration,
  demonstrating,
  onAnswer,
  onSceneEvent,
  hintHighlight,
  tier,
}: NumberLineProps & { tier: SceneTier }) {
  const interaction = useInteraction(() => buildNumberLineScene(activity, tier), onAnswer, {
    reducedMotion,
    calmMode,
    onEvent: onSceneEvent,
  });
  const { start, max } = asNumberLine(activity);
  const { width, height } = canvasSize(max);
  const x0 = tickX(0) - 26;
  const x1 = tickX(max) + 26;
  const pictorial = tier === "pictorial";

  const decor = pictorial ? (
    <g>
      <line x1={x0} y1={AXIS_Y} x2={x1} y2={AXIS_Y} stroke={INK} strokeWidth={3} strokeLinecap="round" />
      <path d={`M ${x1 + 2} ${AXIS_Y} l -12 -7 v 14 z`} fill={INK} />
      <path d={`M ${x0 - 2} ${AXIS_Y} l 12 -7 v 14 z`} fill={INK} />
      <g data-testid="hop-arcs">
        {hopArcs(start, markerTick(interaction.scene, start)).map(([a, b]) => {
          const xa = tickX(a);
          const xb = tickX(b);
          const back = b > a ? -1 : 1; // the arrowhead's barbs trail behind the hop
          return (
            <g key={`${a}-${b}`} data-testid="hop-arc">
              <path
                d={`M ${xa} ${AXIS_Y - 6} Q ${(xa + xb) / 2} ${AXIS_Y - 6 - HOP_RISE * 2} ${xb} ${AXIS_Y - 6}`}
                fill="none"
                stroke="#0072B2"
                strokeWidth={3}
                strokeLinecap="round"
              />
              <path
                d={`M ${xb} ${AXIS_Y - 6} l ${back * 9} -6 M ${xb} ${AXIS_Y - 6} l ${back * 2} -11`}
                stroke="#0072B2"
                strokeWidth={3}
                strokeLinecap="round"
                fill="none"
              />
            </g>
          );
        })}
      </g>
    </g>
  ) : (
    <PondLog x0={x0} x1={x1} y={AXIS_Y} width={width} />
  );

  return (
    <>
      <Stage
        interaction={interaction}
        activity={activity}
        reducedMotion={reducedMotion}
        calmMode={calmMode}
        celebrating={celebrating}
        bigCelebration={bigCelebration}
        demonstrating={demonstrating}
        tier={tier}
        hintHighlight={hintHighlight}
        label={
          pictorial
            ? `Number line from 0 to ${max}, and a marker to move`
            : `Log with lily pads numbered 0 to ${max}, and Rhythm the frog to move`
        }
        snapCaption={(snap) => snap.id.replace(/^tick-/, "")}
        decor={decor}
        decorBounds={
          pictorial
            ? { x: 0, y: AXIS_Y - HOP_RISE - 20, w: width, h: height - AXIS_Y + HOP_RISE + 20 }
            : { x: 0, y: AXIS_Y - 40, w: width, h: height - AXIS_Y + 40 }
        }
      />
      <DoneButton testId="numberline-done" onClick={interaction.touched || !onUntouchedDone ? interaction.commit : onUntouchedDone} disabled={celebrating} />
    </>
  );
}
