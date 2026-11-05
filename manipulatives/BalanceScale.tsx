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
 * Swap Sides and Mystery Stone ask the child to decide: the beam rests on two wooden blocks,
 * propped at the tilt of its starting stones, Pixel stays two colours and the read-out stays
 * empty until Done; then the blocks come away and the seesaw weighs the pans and shows whether
 * they balance. Any move after that props it where it is until the next Done. Otherwise the
 * beam and the read-out would say "needs more" and "balanced" stone by stone, and no first try
 * could miss (wave review, 2026-11-04). The held beam is never drawn level with unequal pans,
 * and stays held while the guide demonstrates (whose ghost moves no stone), so its live
 * weighing never shows (fix-verify, 2026-11-05). Make It Balance keeps its live seesaw.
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

import { useId, useMemo, useState } from "react";
import type { LeverView, StageLever } from "../game/usePhysics";
import type { RendererProps } from "../player/kernel";
import { useInteraction } from "../interaction/useInteraction";
import { boardBounds, buildBalanceScene, MISSING_LABEL_Y, PAN_SNAP_ID, takeBasket } from "../scenes/balanceScene";
import { MAX_TILT } from "../game/physics/lever";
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
  discPositions,
  DISC_R,
} from "./balanceLayout";
import Stage from "../game/Stage";
import DoneButton from "../game/DoneButton";
import AbstractPad from "./AbstractPad";
import { Boulder, LogBeam, PixelOnLog, RiverBed, WovenPan } from "../game/boards";
import { PALETTE } from "../game/palette";

const INK = PALETTE.ink;
/** The missing-side label's font size (scene px). */
const MISSING_LABEL_SIZE = 22;
/** Half the width of a block a waiting beam's pan rests on (scene px). */
const BLOCK_HALF_W = 16;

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

/** The basket a take-away pan's stones are taken off into: a little narrower at its base than at its rim. */
function basketPath(b: { x: number; y: number; w: number; h: number }): string {
  return `M ${b.x} ${b.y + 8} L ${b.x + 10} ${b.y + b.h} L ${b.x + b.w - 10} ${b.y + b.h} L ${b.x + b.w} ${b.y + 8} Z`;
}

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
  // The seesaw, the bank (on a take-away pan the basket the stones taken off go to; they start on the
  // pan), and on an operand board the missing side's label, which rides its pan: as high as it goes
  // when the pan rises to the end stop.
  const bounds = useMemo(() => {
    const b = boardBounds(activity);
    if (spec.missingLabel === "?") return b;
    const top = MISSING_LABEL_Y - MISSING_LABEL_SIZE - Math.ceil(BEAM_HALF * Math.sin(MAX_TILT)) - 4;
    return top < b.y ? { ...b, y: top, h: b.h + (b.y - top) } : b;
  }, [activity, spec]);
  const basket = useMemo(() => takeBasket(activity), [activity]);
  const interaction = useInteraction(() => buildBalanceScene(activity, tier), onAnswer, {
    reducedMotion,
    calmMode,
    onEvent: onSceneEvent,
  });
  const { scene } = interaction;
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const pan = scene.snaps.find((s) => s.id === PAN_SNAP_ID);
  const placed = pan ? pan.occupants.length : 0;
  const state = balanceState(placed, spec.shownValue);
  // Swap Sides and Mystery Stone weigh only on Done: the board as it was when Done was last pressed
  // (its scene version), so any move after a Done props the beam again, even one that puts the pan back
  // to the count Done weighed. Not while the guide demonstrates: its ghost moves no stone.
  const decides = activity.variant === "turnaround" || activity.variant === "any_slot";
  const [checkedAt, setCheckedAt] = useState<number | null>(null);
  const shown = !decides || celebrating === true || checkedAt === interaction.version;

  // The known side's weight is drawn (not pieces); the missing side's weight is the stones on its pan.
  const lever: StageLever = useMemo(
    () => ({
      pivot: { x: PIVOT_X, y: PIVOT_Y },
      arm: BEAM_HALF,
      left: spec.missing === "left" ? { snapId: PAN_SNAP_ID, fixed: 0 } : { snapId: null, fixed: spec.shownValue },
      right: spec.missing === "right" ? { snapId: PAN_SNAP_ID, fixed: 0 } : { snapId: null, fixed: spec.shownValue },
      held: !shown,
      holdOnMove: decides, // a move props it before this board re-renders, so no move is ever weighed live
    }),
    [spec, shown, decides],
  );

  const knownX = spec.shownSide === "left" ? PIVOT_X - BEAM_HALF : PIVOT_X + BEAM_HALF;
  const missingX = spec.missing === "left" ? PIVOT_X - BEAM_HALF : PIVOT_X + BEAM_HALF;
  const panY = PIVOT_Y + PAN_DROP;
  const knownStones = discPositions(spec.shownValue);
  // Swap Sides and Mystery Stone write the missing side over its pan too ("5 + ?", "8 − ?"). The label
  // hangs with the pan, just above its drop zone, so the zone (a white box when drawn) never covers it.
  const operand = spec.missingLabel !== "?";
  const missingCaption = operand ? (
    <text
      data-testid="balance-missing-label"
      x={missingX}
      y={MISSING_LABEL_Y}
      textAnchor="middle"
      fontSize={MISSING_LABEL_SIZE}
      fontWeight={900}
      fill={INK}
      stroke={pictorial ? undefined : "#FFFFFF"}
      strokeWidth={pictorial ? undefined : 4}
      paintOrder={pictorial ? undefined : "stroke"}
    >
      {spec.missingLabel}
    </text>
  ) : null;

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

  /**
   * While the beam waits for Done, a block stands under each pan, from the floor up to the pan where it
   * hangs now: the seesaw is propped, not balanced, so a beam that rests still never reads as "the same".
   */
  const blocks = (view: LeverView | null) =>
    shown ? null : (
      <g data-testid="balance-blocks">
        {[PIVOT_X - BEAM_HALF, PIVOT_X + BEAM_HALF].map((x) => {
          const side = x < PIVOT_X ? "left" : "right";
          const o = view === null ? { x: 0, y: 0 } : side === "left" ? view.left : view.right;
          const top = panY + PAN_H + o.y;
          const h = Math.max(0, FLOOR_Y - top);
          const bx = x + o.x - BLOCK_HALF_W;
          return (
            <g key={side} data-testid={`balance-block-${side}`}>
              <rect x={bx} y={top} width={BLOCK_HALF_W * 2} height={h} rx={3} fill={pictorial ? "#ffffff" : PALETTE.bark} stroke={INK} strokeWidth={2.5} />
              {h > 16 && <line x1={bx} y1={top + h / 2} x2={bx + BLOCK_HALF_W * 2} y2={top + h / 2} stroke={pictorial ? INK : "#9A6B44"} strokeWidth={2} />}
            </g>
          );
        })}
      </g>
    );

  const decor = (view: LeverView | null) => pictorial ? (
    <g>
      <line x1={0} y1={FLOOR_Y} x2={SCENE_W} y2={FLOOR_Y} stroke={INK} strokeWidth={2.5} strokeLinecap="round" />
      {blocks(view)}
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
                  fill={PALETTE.sky}
                  stroke={INK}
                  strokeWidth={1.8}
                />
              ))}
            {x === missingX && missingCaption}
          </>,
        ),
      )}
      <text x={knownX} y={PIVOT_Y - 50} textAnchor="middle" fontSize={22} fontWeight={900} fill={INK}>
        {spec.shownLabel}
      </text>
      {basket && (
        // a line drawing of the basket, so it never reads as a second pan
        <g data-testid="take-basket">
          <path d={basketPath(basket)} fill="#ffffff" stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
          <line x1={basket.x - 3} y1={basket.y + 5} x2={basket.x + basket.w + 3} y2={basket.y + 5} stroke={INK} strokeWidth={4} strokeLinecap="round" />
        </g>
      )}
    </g>
  ) : (
    <g>
      <RiverBed width={SCENE_W} floorY={FLOOR_Y} />
      <Boulder cx={PIVOT_X} top={PIVOT_Y} bottom={FLOOR_Y + 4} halfWidth={FULCRUM_HALF_W + 6} />
      {blocks(view)}
      {beam(
        view,
        <>
          <LogBeam cx={PIVOT_X} cy={PIVOT_Y} half={BEAM_HALF} thick={BEAM_H} />
          <PixelOnLog cx={PIVOT_X} cy={PIVOT_Y - BEAM_H / 2 - 1} balanced={shown && state === "balanced"} uid={uid} />
        </>,
      )}
      {[PIVOT_X - BEAM_HALF, PIVOT_X + BEAM_HALF].map((x) =>
        hangPan(
          view,
          x,
          <>
            <WovenPan x={x} top={PIVOT_Y} panY={panY} halfWidth={PAN_HALF_W} height={PAN_H} />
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
            {x === missingX && missingCaption}
          </>,
        ),
      )}
      <text x={knownX} y={PIVOT_Y - 56} textAnchor="middle" fontSize={22} fontWeight={900} fill={INK} stroke="#FFFFFF" strokeWidth={4} paintOrder="stroke">
        {spec.shownLabel}
      </text>
      {basket && (
        // a woven basket on the bank, for the stones taken off
        <g data-testid="take-basket">
          <path d={basketPath(basket)} fill={PALETTE.bark} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
          <rect x={basket.x - 3} y={basket.y} width={basket.w + 6} height={11} rx={5.5} fill={PALETTE.bark} stroke={INK} strokeWidth={2.5} />
        </g>
      )}
    </g>
  );

  const stones = pictorial ? "dots" : "river stones";
  /** The pan's starting stones, counted: "1 dot", "5 river stones". */
  const startStones = `${spec.start} ${spec.start === 1 ? stones.slice(0, -1) : stones}`;
  const label = !operand
    ? pictorial
      ? `Balance drawing: ${spec.shownLabel} on the ${spec.shownSide} side, an empty pan on the ${spec.missing} side, and dots to put on it`
      : `Log seesaw: ${spec.shownLabel} on the ${spec.shownSide} side, an empty pan on the ${spec.missing} side, and river stones to put on it`
    : `${pictorial ? "Balance drawing" : "Log seesaw"}: ${spec.shownLabel} on the ${spec.shownSide} side, ${spec.missingLabel} on the ${spec.missing} side, ${
        spec.mode === "take"
          ? `whose pan holds ${startStones} to take off into the basket`
          : `whose pan holds ${startStones}, and more ${stones} to put on it`
      }`;

  const fullLabel = shown ? label : `${label}. The seesaw rests on blocks until you press Done`;

  return (
    <>
      <p data-testid="balance-known" className="sr-only">
        <span>{spec.shownLabel}</span> <span aria-hidden="true">({spec.shownValue})</span>
      </p>
      {operand && (
        <p data-testid="balance-missing" className="sr-only">
          {spec.missingLabel}
        </p>
      )}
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
        label={fullLabel}
        decor={decor}
        lever={lever}
        decorBounds={bounds}
      />
      {/* The read-out sits beside the Done button, so the whole seesaw fits a tablet screen. While a
          Swap Sides or Mystery Stone board waits for Done, the read-out keeps its place, empty, and as wide
          as its widest words, so Done never moves when the read-out fills or empties. */}
      <div className="flex flex-wrap items-end justify-center gap-x-6">
        <div className="mb-3 grid">
          {decides && (
            <span aria-hidden="true" data-testid="balance-state-sizer" className="invisible col-start-1 row-start-1 flex min-h-[2.75rem] items-center gap-2 border-[3px] px-5 py-1 text-xl font-black">
              <span>{STATE_ICON["needs more"]}</span>needs more
            </span>
          )}
          <p
            data-testid="balance-state"
            data-shown={shown}
            aria-live="polite"
            className={`col-start-1 row-start-1 m-0 flex min-h-[2.75rem] items-center justify-center gap-2 rounded-full px-5 py-1 text-xl font-black text-jg-ink ${
              decides ? "" : "w-fit"
            } ${shown ? "border-[3px] border-jg-ink bg-white" : ""}`}
          >
            {shown && (
              <>
                <span aria-hidden="true">{STATE_ICON[state]}</span>
                {state}
              </>
            )}
          </p>
        </div>
        <DoneButton
          testId="balance-done"
          onClick={
            interaction.touched || !onUntouchedDone
              ? () => {
                  setCheckedAt(interaction.version);
                  interaction.commit();
                }
              : onUntouchedDone
          }
          disabled={celebrating}
        />
      </div>
    </>
  );
}
