/**
 * Balance scale — a seesaw with the known side already loaded (its stones are
 * drawn, its expression labelled); the child puts stones on the empty pan until
 * the beam levels. The beam is a real lever (the stage's physics): it tilts from the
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
 */

import { useMemo } from "react";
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

const INK = "#1f2937";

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
  const pan = scene.snaps.find((s) => s.id === PAN_SNAP_ID);
  const placed = pan ? pan.occupants.length : 0;
  const state = balanceState(placed, spec.shownValue);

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
            {/* The known side's weights, drawn as the same plain dots the child moves. */}
            {x === knownX &&
              knownStones.map((p, i) => (
                <circle
                  key={i}
                  data-testid="known-dot"
                  cx={knownX + p.x}
                  cy={panY + PAN_H / 2 + p.y}
                  r={DISC_R}
                  fill="#0072B2"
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
      <rect x={0} y={FLOOR_Y} width={SCENE_W} height={10} rx={5} fill="#c7b89a" />
      <path
        d={`M ${PIVOT_X - FULCRUM_HALF_W} ${FLOOR_Y} L ${PIVOT_X} ${PIVOT_Y} L ${PIVOT_X + FULCRUM_HALF_W} ${FLOOR_Y} Z`}
        fill="#a0703f"
        stroke="#5c3d1e"
        strokeWidth={3}
      />
      {beam(
        view,
        <rect
          x={PIVOT_X - BEAM_HALF - 10}
          y={PIVOT_Y - BEAM_H / 2}
          width={BEAM_HALF * 2 + 20}
          height={BEAM_H}
          rx={5}
          fill="#c98b4b"
          stroke="#5c3d1e"
          strokeWidth={3}
        />,
      )}
      {[PIVOT_X - BEAM_HALF, PIVOT_X + BEAM_HALF].map((x) =>
        hangPan(
          view,
          x,
          <>
            <line x1={x} y1={PIVOT_Y} x2={x} y2={panY} stroke="#5c3d1e" strokeWidth={2} />
            <rect
              x={x - PAN_HALF_W}
              y={panY}
              width={PAN_HALF_W * 2}
              height={PAN_H}
              rx={6}
              fill="#8a6a3c"
              stroke="#3d2a12"
              strokeWidth={2.5}
            />
            {/* The known side's stones, already resting on its pan. */}
            {x === knownX &&
              knownStones.map((p, i) => (
                <ellipse
                  key={i}
                  cx={knownX + p.x}
                  cy={panY + PAN_H / 2 + p.y}
                  rx={DISC_R}
                  ry={DISC_R * 0.82}
                  fill="#8E9AAF"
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
  );

  return (
    <>
      <p data-testid="balance-known" className="sr-only">
        <span>{spec.shownLabel}</span> <span aria-hidden="true">({spec.shownValue})</span>
      </p>
      <Stage
        interaction={interaction}
        activity={activity}
        reducedMotion={reducedMotion}
        calmMode={calmMode}
        celebrating={celebrating}
        tier={tier}
        hintHighlight={hintHighlight}
        snapAliases={snapAliases}
        label={
          pictorial
            ? `Balance drawing: ${spec.shownLabel} on the ${spec.shownSide} side, an empty pan on the ${spec.missing} side, and dots to put on it`
            : `Seesaw: ${spec.shownLabel} on the ${spec.shownSide} side, an empty pan on the ${spec.missing} side, and stones to put on it`
        }
        decor={decor}
        lever={lever}
        decorBounds={{ x: 0, y: PIVOT_Y - 76, w: SCENE_W, h: SCENE_H - PIVOT_Y + 76 }}
      />
      <p
        data-testid="balance-state"
        aria-live="polite"
        className="m-0 mt-2 flex items-center justify-center gap-2 text-xl font-black"
      >
        <span aria-hidden="true">{STATE_ICON[state]}</span>
        {state}
      </p>
      <DoneButton testId="balance-done" onClick={interaction.commit} disabled={celebrating} />
    </>
  );
}
