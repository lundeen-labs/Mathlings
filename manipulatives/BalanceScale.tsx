/**
 * Balance scale on Seesaw River: a log seesaw on a boulder, with the known side's
 * woven pan already loaded (its river stones are drawn, its expression labelled); the
 * child puts stones on the empty pan until the log levels. Pixel the Chameleon lies
 * along the log, each half the colour of its side, and turns one colour from nose to
 * tail when both sides weigh the same. The beam is a real lever (the stage's physics): it tilts from the
 * torque of the stones resting on each pan, the pans ride up and down on its ends,
 * and it wobbles and settles level when both sides weigh the same. The visible
 * "balanced / needs more / too many" read-out says the same thing in words. Plays on
 * the shared {@link Stage}.
 *
 * CPA tiers (from `cpaLevel`, else the authored `activity.cpa`):
 *   concrete  — a wooden seesaw with grey stones;
 *   pictorial — the same pan, moves, tilt and read-out drawn as an ink line drawing
 *               with plain dots for weights (the known side's weights are the same dots);
 *   abstract  — the sentence only, missing side as "?" ("3 + 4 = ?"), on the
 *               {@link AbstractPad}.
 * The board is keyed on the tier, so a tier change builds a fresh scene.
 *
 * Hint highlight: the hint copy names the missing side ("balance-right"); here that
 * is the one missing pan, so it is aliased to the pan snap for the ring.
 *
 * Swap Sides and Mystery Stone (`term`): the missing pan opens holding the known number of
 * its sum as locked stones (drawn lighter with a dashed outline, the app's "already there"
 * look), and the side is labelled over that pan with the box in the unknown's place
 * ("5 + ?", "? + 3"). The beam and the read-out weigh the pan's total, locked stones included.
 */

import { useId, useMemo } from "react";
import type { LeverView, StageLever } from "../game/usePhysics";
import type { RendererProps } from "../player/kernel";
import { useInteraction } from "../interaction/useInteraction";
import { buildBalanceScene, PAN_SNAP_ID } from "../scenes/balanceScene";
import type { SceneTier } from "../scenes/tier";
import {
  asBalance,
  BEAM_HALF,
  BEAM_H,
  PAN_DROP,
  PAN_HALF_W,
  PAN_H,
  PIVOT_X,
  PIVOT_Y,
  FULCRUM_HALF_W,
  FLOOR_Y,
  SCENE_W,
  SCENE_H,
  discPositions,
  DISC_R,
} from "./balanceLayout";
import Stage from "../game/Stage";
import DoneButton from "../game/DoneButton";
import AbstractPad from "./AbstractPad";
import { Boulder, LogBeam, PixelOnLog, RiverBed, WovenPan } from "../game/boards";
import { PALETTE } from "../game/palette";

const INK = PALETTE.ink;

type BalanceState = "balanced" | "needs more" | "too many";

function balanceState(placed: number, key: number): BalanceState {
  if (placed === key) return "balanced";
  return placed < key ? "needs more" : "too many";
}

/** Icon beside the state words — meaning is in the words, never colour alone. */
const STATE_ICON: Record<BalanceState, string> = {
  balanced: "⚖️",
  "needs more": "⬆️",
  "too many": "⬇️",
};

export interface BalanceScaleProps extends RendererProps {
  /** Kept for API compatibility; the stage is always the DOM/SVG path. */
  testHarness?: boolean;
}

export default function BalanceScale(props: BalanceScaleProps) {
  const level = props.cpaLevel ?? props.activity.cpa;
  return (
    <div data-testid="balance" data-tier={level}>
      {level === "abstract" ? <AbstractPad {...props} /> : <BalanceBoard key={level} {...props} tier={level} />}
    </div>
  );
}

function BalanceBoard({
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
}: BalanceScaleProps & { tier: SceneTier }) {
  // asBalance throws on the wrong activity type before the scene is built.
  const spec = useMemo(() => asBalance(activity), [activity]);
  const pictorial = tier === "pictorial";
  const snapAliases = useMemo(() => ({ [`balance-${spec.missing}`]: [PAN_SNAP_ID] }), [spec.missing]);
  const interaction = useInteraction(() => buildBalanceScene(activity, tier), onAnswer, {
    reducedMotion,
    calmMode,
    onEvent: onSceneEvent,
  });
  const { scene } = interaction;
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const pan = scene.snaps.find((s) => s.id === PAN_SNAP_ID);
  const placed = pan ? pan.occupants.length : 0; // every stone on the missing pan, the locked ones included: the pan's total weight
  const state = balanceState(placed, spec.shownValue); // level when the pan's total equals the known side
  const missingX = spec.missing === "left" ? PIVOT_X - BEAM_HALF : PIVOT_X + BEAM_HALF; // where the missing pan hangs
  // The missing pan in words for the board's name: "an empty pan on the right side", or, when it opens
  // with locked stones, "a pan on the right side with 5 river stones already on it".
  /** Describe the missing pan in words for the board's name. Inputs: the noun for one locked stone and the noun for many. Returns the phrase (an empty pan, or a pan with the locked stones already on it); changes nothing. */
  const panWords = (one: string, many: string) =>
    spec.lockedCount > 0 // the pan opens with locked stones already on it
      // with locked stones: name the side and how many river stones are already on it
      ? `a pan on the ${spec.missing} side with ${spec.lockedCount} ${spec.lockedCount === 1 ? one : many} already on it`
      : `an empty pan on the ${spec.missing} side`; // otherwise: an empty pan on the missing side

  // The known side's weight is drawn (not pieces); the missing side's weight is the stones on its pan.
  const lever: StageLever = useMemo(
    () => ({
      pivot: { x: PIVOT_X, y: PIVOT_Y },
      arm: BEAM_HALF,
      left: spec.missing === "left" ? { snapId: PAN_SNAP_ID, fixed: 0 } : { snapId: null, fixed: spec.shownValue },
      right: spec.missing === "right" ? { snapId: PAN_SNAP_ID, fixed: 0 } : { snapId: null, fixed: spec.shownValue },
    }),
    [spec],
  );

  const knownX = spec.shownSide === "left" ? PIVOT_X - BEAM_HALF : PIVOT_X + BEAM_HALF;
  const panY = PIVOT_Y + PAN_DROP;
  const knownStones = discPositions(spec.shownValue);

  /** The beam turns on the pivot; each pan (and what is drawn on it) hangs from its beam end. */
  const beam = (view: LeverView | null, body: React.ReactNode) => (
    <g
      data-testid="balance-beam"
      data-lever-part="beam"
      data-angle={view?.restAngle ?? 0}
      transform={`rotate(${(view?.angle ?? 0).toFixed(3)} ${PIVOT_X} ${PIVOT_Y})`}
    >
      {body}
    </g>
  );
  const hangPan = (view: LeverView | null, x: number, body: React.ReactNode) => {
    const side = x < PIVOT_X ? "left" : "right";
    const o = view === null ? { x: 0, y: 0 } : side === "left" ? view.left : view.right;
    return (
      <g key={x} data-lever-part={`pan-${side}`} transform={`translate(${o.x.toFixed(3)} ${o.y.toFixed(3)})`}>
        {body}
      </g>
    );
  };

  const decor = (view: LeverView | null) => pictorial ? (
    <g>
      <line x1={0} y1={FLOOR_Y} x2={SCENE_W} y2={FLOOR_Y} stroke={INK} strokeWidth={2.5} strokeLinecap="round" />
      <path
        d={`M ${PIVOT_X - FULCRUM_HALF_W} ${FLOOR_Y} L ${PIVOT_X} ${PIVOT_Y} L ${PIVOT_X + FULCRUM_HALF_W} ${FLOOR_Y} Z`}
        fill="#ffffff"
        stroke={INK}
        strokeWidth={2.5}
      />
      {beam(
        view,
        <line
          x1={PIVOT_X - BEAM_HALF - 10}
          y1={PIVOT_Y}
          x2={PIVOT_X + BEAM_HALF + 10}
          y2={PIVOT_Y}
          stroke={INK}
          strokeWidth={4}
          strokeLinecap="round"
        />,
      )}
      {[PIVOT_X - BEAM_HALF, PIVOT_X + BEAM_HALF].map((x) =>
        hangPan(
          view,
          x,
          <>
            <line x1={x} y1={PIVOT_Y} x2={x} y2={panY} stroke={INK} strokeWidth={1.5} />
            <line
              x1={x - PAN_HALF_W}
              y1={panY}
              x2={x + PAN_HALF_W}
              y2={panY}
              stroke={INK}
              strokeWidth={3}
              strokeLinecap="round"
            />
            {/* Swap Sides and Mystery Stone: the missing side written out, the box in the unknown's place. It hangs
                with the pan, so it stays clear of the stones it names when the light pan rides up. */}
            {x === missingX && spec.missingLabel !== null && ( // show the missing side's written label only over the missing pan, and only when the item has one
              // the label text, drawn above the pan
              <text data-testid="balance-missing-label" x={missingX} y={PIVOT_Y - 50} textAnchor="middle" fontSize={22} fontWeight={900} fill={INK}>
                {/* the label's words, with the box in the unknown's place */}
                {spec.missingLabel}
              </text>
            )}
            {/* The known side's weights, drawn as the same plain dots the child moves. */}
            {x === knownX &&
              knownStones.map((p, i) => (
                <circle
                  key={i}
                  data-testid="known-dot"
                  cx={knownX + p.x}
                  cy={panY + PAN_H / 2 + p.y}
                  r={DISC_R}
                  fill={PALETTE.sky}
                  stroke={INK}
                  strokeWidth={1.8}
                />
              ))}
          </>,
        ),
      )}
      <text x={knownX} y={PIVOT_Y - 50} textAnchor="middle" fontSize={22} fontWeight={900} fill={INK}>
        {spec.shownLabel}
      </text>
    </g>
  ) : (
    <g>
      <RiverBed width={SCENE_W} floorY={FLOOR_Y} />
      <Boulder cx={PIVOT_X} top={PIVOT_Y} bottom={FLOOR_Y + 4} halfWidth={FULCRUM_HALF_W + 6} />
      {beam(
        view,
        <>
          <LogBeam cx={PIVOT_X} cy={PIVOT_Y} half={BEAM_HALF} thick={BEAM_H} />
          <PixelOnLog cx={PIVOT_X} cy={PIVOT_Y - BEAM_H / 2 - 1} balanced={state === "balanced"} uid={uid} />
        </>,
      )}
      {[PIVOT_X - BEAM_HALF, PIVOT_X + BEAM_HALF].map((x) =>
        hangPan(
          view,
          x,
          <>
            <WovenPan x={x} top={PIVOT_Y} panY={panY} halfWidth={PAN_HALF_W} height={PAN_H} />
            {/* Swap Sides and Mystery Stone: the missing side written out over its pan, the box in the unknown's
                place. It hangs with the pan, so it stays clear of the stones it names when the light pan rides up. */}
            {x === missingX && spec.missingLabel !== null && ( // show the missing side's written label only over the missing pan, and only when the item has one
              // the label text, drawn above the pan with a white outline so it reads over the scene
              <text data-testid="balance-missing-label" x={missingX} y={PIVOT_Y - 56} textAnchor="middle" fontSize={22} fontWeight={900} fill={INK} stroke="#FFFFFF" strokeWidth={4} paintOrder="stroke">
                {/* the label's words, with the box in the unknown's place */}
                {spec.missingLabel}
              </text>
            )}
            {/* The known side's river stones, already resting on its pan. */}
            {x === knownX &&
              knownStones.map((p, i) => (
                <ellipse
                  key={i}
                  cx={knownX + p.x}
                  cy={panY + PAN_H / 2 + p.y}
                  rx={DISC_R}
                  ry={DISC_R * 0.82}
                  fill="#B7C0CB"
                  stroke={INK}
                  strokeWidth={1.8}
                />
              ))}
          </>,
        ),
      )}
      <text x={knownX} y={PIVOT_Y - 56} textAnchor="middle" fontSize={22} fontWeight={900} fill={INK} stroke="#FFFFFF" strokeWidth={4} paintOrder="stroke">
        {spec.shownLabel}
      </text>
    </g>
  );

  return (
    <>
      <p data-testid="balance-known" className="sr-only">
        {/* the hidden side as written over its pan, read in the board's order: "? + 3 = 8" when it is on the left */}
        {spec.missingLabel !== null && spec.missing === "left" && <span>{spec.missingLabel} = </span>}
        <span>{spec.shownLabel}</span> <span aria-hidden="true">({spec.shownValue})</span>
        {/* and "3 + 5 = 5 + ?" when it is on the right */}
        {spec.missingLabel !== null && spec.missing === "right" && <span> = {spec.missingLabel}</span>}
      </p>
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
        snapAliases={snapAliases}
        label={
          pictorial
            ? `Balance drawing: ${spec.shownLabel} on the ${spec.shownSide} side, ${panWords("dot", "dots")}, and dots to put on it` // the pictorial board's name
            : `Log seesaw: ${spec.shownLabel} on the ${spec.shownSide} side, ${panWords("river stone", "river stones")}, and river stones to put on it` // the concrete board's name
        }
        decor={decor}
        lever={lever}
        decorBounds={{ x: 0, y: PIVOT_Y - 82, w: SCENE_W, h: SCENE_H - PIVOT_Y + 82 }}
      />
      {/* The read-out sits beside the Done button, so the whole seesaw fits a tablet screen. */}
      <div className="flex flex-wrap items-end justify-center gap-x-6">
        <p
          data-testid="balance-state"
          aria-live="polite"
          className="m-0 mb-3 flex w-fit items-center justify-center gap-2 rounded-full border-[3px] border-jg-ink bg-white px-5 py-1 text-xl font-black text-jg-ink"
        >
          <span aria-hidden="true">{STATE_ICON[state]}</span>
          {state}
        </p>
        <DoneButton testId="balance-done" onClick={interaction.touched || !onUntouchedDone ? interaction.commit : onUntouchedDone} disabled={celebrating} />
      </div>
    </>
  );
}
