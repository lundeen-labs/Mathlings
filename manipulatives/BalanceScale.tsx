/**
 * Balance scale — a seesaw with the known side already loaded (its stones are
 * drawn, its expression labelled); the child puts stones on the empty pan until
 * the beam levels. The beam tilt and the visible "balanced / needs more / too many"
 * read-out are the scale's own physics, as on a real balance. Plays on the shared
 * {@link Stage}.
 */

import { useMemo } from "react";
import type { RendererProps } from "../player/kernel";
import { useInteraction } from "../interaction/useInteraction";
import { buildBalanceScene, PAN_SNAP_ID } from "../scenes/balanceScene";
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

/** Beam tilt in degrees for the visual (sign only — the heavier side drops). */
const TILT_DEG = 7;

export interface BalanceScaleProps extends RendererProps {
  /** Kept for API compatibility; the stage is always the DOM/SVG path. */
  testHarness?: boolean;
}

export default function BalanceScale({
  activity,
  reducedMotion,
  calmMode,
  celebrating,
  onAnswer,
  onSceneEvent,
  cpaLevel,
}: BalanceScaleProps) {
  // asBalance throws on the wrong activity type before the scene is built.
  const spec = useMemo(() => asBalance(activity), [activity]);
  const level = cpaLevel ?? activity.cpa;
  const interaction = useInteraction(() => buildBalanceScene(activity, level), onAnswer, {
    reducedMotion,
    calmMode,
    onEvent: onSceneEvent,
  });
  const { scene } = interaction;
  const pan = scene.snaps.find((s) => s.id === PAN_SNAP_ID);
  const placed = pan ? pan.occupants.length : 0;
  const state = balanceState(placed, spec.shownValue);

  // Right side heavier → the beam rotates clockwise (positive).
  const rightHeavy = spec.missing === "right" ? placed - spec.shownValue : spec.shownValue - placed;
  const angle = rightHeavy === 0 ? 0 : Math.sign(rightHeavy) * TILT_DEG;

  const knownX = spec.shownSide === "left" ? PIVOT_X - BEAM_HALF : PIVOT_X + BEAM_HALF;
  const panY = PIVOT_Y + PAN_DROP;
  const knownStones = discPositions(spec.shownValue);

  const decor = (
    <g>
      <rect x={0} y={FLOOR_Y} width={SCENE_W} height={10} rx={5} fill="#c7b89a" />
      <path
        d={`M ${PIVOT_X - FULCRUM_HALF_W} ${FLOOR_Y} L ${PIVOT_X} ${PIVOT_Y} L ${PIVOT_X + FULCRUM_HALF_W} ${FLOOR_Y} Z`}
        fill="#a0703f"
        stroke="#5c3d1e"
        strokeWidth={3}
      />
      <g
        data-testid="balance-beam"
        data-angle={angle}
        style={{
          transform: `rotate(${angle}deg)`,
          transformOrigin: `${PIVOT_X}px ${PIVOT_Y}px`,
          transition: reducedMotion || calmMode ? "none" : "transform 500ms cubic-bezier(.34,1.56,.64,1)",
        }}
      >
        <rect
          x={PIVOT_X - BEAM_HALF - 10}
          y={PIVOT_Y - BEAM_H / 2}
          width={BEAM_HALF * 2 + 20}
          height={BEAM_H}
          rx={5}
          fill="#c98b4b"
          stroke="#5c3d1e"
          strokeWidth={3}
        />
      </g>
      {[PIVOT_X - BEAM_HALF, PIVOT_X + BEAM_HALF].map((x) => (
        <g key={x}>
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
        </g>
      ))}
      {/* The known side's stones, already resting on its pan. */}
      {knownStones.map((p, i) => (
        <ellipse
          key={i}
          cx={knownX + p.x}
          cy={panY + PAN_H / 2 + p.y}
          rx={DISC_R}
          ry={DISC_R * 0.82}
          fill="#8E9AAF"
          stroke="#1f2937"
          strokeWidth={1.8}
        />
      ))}
      <text x={knownX} y={PIVOT_Y - 50} textAnchor="middle" fontSize={22} fontWeight={900} fill="#1f2937">
        {spec.shownLabel}
      </text>
    </g>
  );

  return (
    <div data-testid="balance">
      <p data-testid="balance-known" className="sr-only">
        <span>{spec.shownLabel}</span> <span aria-hidden="true">({spec.shownValue})</span>
      </p>
      <Stage
        interaction={interaction}
        activity={activity}
        reducedMotion={reducedMotion}
        calmMode={calmMode}
        celebrating={celebrating}
        label={`Seesaw: ${spec.shownLabel} on the ${spec.shownSide} side, an empty pan on the ${spec.missing} side, and stones to put on it`}
        decor={decor}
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
    </div>
  );
}
