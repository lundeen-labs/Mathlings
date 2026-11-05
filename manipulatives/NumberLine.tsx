/**
 * Number line, played as the game of the place it belongs to (`numberLineTheme`):
 *   Lily Pond     Leap Frog: Rhythm leaps lily pad to lily pad along a log over the pond;
 *   Banana Grove  Beaker swings vine knot to vine knot (counting on), or, counting back, Five
 *                 Little Monkeys Jumping on the Bed: the bed above the line holds as many monkeys
 *                 as the marker's number and the ones that fell off sit beside it;
 *                 Start Here: Beaker hops stepping stones 0 to 20 across a stream, from the stone
 *                 he starts on;
 *                 Vine Climb by Tens: the vine has a knot only every 10 (0 to 100), and one swing
 *                 is one knot;
 *                 Coconut Countdown: a palm over the stepping stones holds as many coconuts as the
 *                 marker's number, and the ones that dropped lie at its foot.
 * The child drags the marker along the line to the target number (axis-constrained, one hop per
 * number). Plays on the shared {@link Stage}.
 *
 * CPA tiers (from `cpaLevel`, else the authored `activity.cpa`):
 *   concrete  — the place's game, as above;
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
import { CoconutPalm, MonkeyBed, PondLog, StoneStream, VineRope } from "../game/boards"; // CoconutPalm, StoneStream: Coconut Countdown and Start Here
import { numberLineTheme } from "../game/guides";
import { usePoseOnly } from "../game/characters/motionGate";
import { PALETTE } from "../game/palette";

const INK = PALETTE.ink;
/** Height of a hop arc's peak above the axis (scene px). */
const HOP_RISE = 34;

export interface NumberLineProps extends RendererProps {
  /** Kept for API compatibility; the stage is always the DOM/SVG path. */
  testHarness?: boolean;
}

/**
 * The number the marker stands on: its snap's when it is set down, else (mid-drag, when it has
 * been lifted off its snap) the stop nearest to where it is, so the drawn hops follow the hand
 * instead of vanishing while the marker is carried. Inputs: the scene, the start number (used when
 * there is no marker) and the gap between stops (default 1; 10 on the vine of tens). Returns a stop's
 * number (always a multiple of `tick`).
 */
export function markerTick(scene: Scene, start: number, tick = 1): number {
  const m = scene.entities.get("marker");
  if (m === undefined) return start;
  const occupied = m.occupies !== null ? /^tick-(\d+)$/.exec(m.occupies) : null;
  if (occupied !== null) return Number(occupied[1]); // set down on a stop
  const pitch = tickX(tick, tick) - tickX(0, tick); // scene px between two stops
  return Math.max(0, Math.round((m.pos.x - tickX(0, tick)) / pitch)) * tick; // the nearest stop's number
}

/**
 * One hop per stop from `start` to `at`, as [from, to] number pairs. Inputs: the two numbers and the
 * gap between stops (default 1: one hop per number; 10 on the vine of tens: one hop per ten).
 * Returns the hops in order; none when the marker has not moved.
 */
export function hopArcs(start: number, at: number, tick = 1): Array<[number, number]> {
  const dir = at >= start ? tick : -tick; // a hop forward or back, one stop long
  const hops: Array<[number, number]> = []; // the hops so far
  for (let n = start; n !== at && hops.length < 1000; n += dir) hops.push([n, n + dir]); // walk stop by stop (bounded, never endless)
  return hops;
}

/** Above this many stops, a line labels only every other stop, so two-digit numbers never crowd on a phone. */
export const LABEL_EVERY_STOP_UP_TO = 11; // 0..10 keeps every label, as before

/**
 * The caption drawn under one stop. Inputs: the stop's number, how many gaps the line has (max / tick), and
 * the start number. Returns the number as text, or "" for an odd stop on a long line (0..20: Start Here,
 * Coconut Countdown); the start always keeps its label so the child can see where the count begins. Every
 * stop stays a drop target with its full accessible name; only the printed label is thinned. Pure.
 */
export function stopCaption(n: number, gaps: number, start: number): string {
  if (gaps + 1 <= LABEL_EVERY_STOP_UP_TO || n === start) return String(n); // a short line, or the starting stop: always labelled
  return n % 2 === 0 ? String(n) : ""; // a long line: even stops only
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
  const { start, max, tick } = asNumberLine(activity); // tick: the gap between stops (10 on the vine of tens)
  const { width, height } = canvasSize(max, tick); // the line's canvas
  const x0 = tickX(0, tick) - 26; // just before the first stop
  const x1 = tickX(max, tick) + 26; // just after the last stop
  const pictorial = tier === "pictorial";
  const theme = numberLineTheme(activity);
  const still = usePoseOnly(reducedMotion, calmMode);
  const at = markerTick(interaction.scene, start, tick); // the number the marker stands on now
  /** How far above the line the bed reaches (scene px), for the fitted board. */
  const BED_RISE = 190;
  /** How far above the line the palm's crown reaches (scene px), for the fitted board. */
  const PALM_RISE = 250;
  /** Where the palm grows: over the middle of the line, clear of the play screen's corner buttons (Map, sound). */
  const palmX = tickX(Math.round(max / 2), tick);

  const decor = pictorial ? (
    <g>
      <line x1={x0} y1={AXIS_Y} x2={x1} y2={AXIS_Y} stroke={INK} strokeWidth={3} strokeLinecap="round" />
      <path d={`M ${x1 + 2} ${AXIS_Y} l -12 -7 v 14 z`} fill={INK} />
      <path d={`M ${x0 - 2} ${AXIS_Y} l 12 -7 v 14 z`} fill={INK} />
      <g data-testid="hop-arcs">
        {/* one blue arc per hop from the start to where the marker is */}
        {hopArcs(start, at, tick).map(([a, b]) => {
          const xa = tickX(a, tick); // where the hop leaves
          const xb = tickX(b, tick); // where it lands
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
  ) : theme === "vines" ? (
    <VineRope x0={x0} x1={x1} y={AXIS_Y} />
  ) : theme === "stones" ? ( // stepping-stones theme
    <StoneStream x0={x0} x1={x1} y={AXIS_Y} width={width} /* Start Here: stepping stones across a stream */ /> // draw the stream of stones
  ) : theme === "palm" ? ( // palm theme
    // the palm and the stones it shares the line with
    <g>
      {/* the palm with its coconuts up and fallen */}
      <CoconutPalm cx={palmX} y={AXIS_Y} up={at} fell={Math.max(0, start - at)} still={still} /* one coconut up per number; the dropped ones at its foot */ />
      {/* the stepping stones under the palm */}
      <StoneStream x0={x0} x1={x1} y={AXIS_Y} width={width} /* the stones Beaker hops back along */ />
    </g>
  ) : theme === "bed" ? (
    <g>
      <VineRope x0={x0} x1={x1} y={AXIS_Y} />
      <MonkeyBed cx={width / 2} y={AXIS_Y - 112} onBed={Math.min(at, start)} fell={Math.max(0, start - at)} still={still} />
    </g>
  ) : (
    <PondLog x0={x0} x1={x1} y={AXIS_Y} width={width} />
  );
  const by = tick > 1 ? ` by ${tick}s` : ""; // a skip-count line says how its stops go up
  const label = pictorial
    ? `Number line from 0 to ${max}${by}, and a marker to move` // pictorial tier: a plain number line
    : theme === "pond"
      ? `Log with lily pads numbered 0 to ${max}, and Rhythm the frog to move`
      : theme === "bed"
        // bed theme: say how many monkeys jump and how many fell
        ? `A bed with ${Math.min(at, start)} little monkeys jumping on it, ${Math.max(0, start - at)} fell off. Vine knots numbered 0 to ${max}, and Beaker the monkey to move`
        : theme === "stones" // stepping-stones theme
          ? `Stepping stones numbered 0 to ${max} across a stream, and Beaker the monkey to move` // stones label
          : theme === "palm" // palm theme
            // palm theme: say how many coconuts are up and how many dropped
            ? `A palm with ${at} ${at === 1 ? "coconut" : "coconuts"} still up, ${Math.max(0, start - at)} dropped. Stepping stones numbered 0 to ${max}, and Beaker the monkey to move`
            : `A vine with knots numbered 0 to ${max}${by}, and Beaker the monkey to move`; // default vine theme label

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
        label={label}
        snapCaption={(snap) => stopCaption(Number(snap.id.replace(/^tick-/, "")), max / tick, start)} // spoken caption for each stop, from its tick number
        decor={decor}
        decorBounds={
          pictorial
            ? { x: 0, y: AXIS_Y - HOP_RISE - 20, w: width, h: height - AXIS_Y + HOP_RISE + 20 }
            : theme === "bed"
              ? { x: 0, y: AXIS_Y - BED_RISE, w: width + 90, h: height - AXIS_Y + BED_RISE }
              : theme === "palm" // palm theme gets room for the crown
                ? { x: 0, y: AXIS_Y - PALM_RISE, w: width, h: height - AXIS_Y + PALM_RISE } // the palm's crown over the line
                : { x: 0, y: AXIS_Y - 80, w: width, h: height - AXIS_Y + 80 } // other themes use the default bounds
        }
      />
      <DoneButton testId="numberline-done" onClick={interaction.touched || !onUntouchedDone ? interaction.commit : onUntouchedDone} disabled={celebrating} />
    </>
  );
}
