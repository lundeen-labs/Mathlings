/**
 * Ten-frame manipulative — the reference adapter. It builds the ten-frame
 * {@link Scene} ({@link buildTenFrameScene}), binds it with {@link useInteraction},
 * and plays it on the shared {@link Stage}: in Banana Grove the child drags (or taps)
 * bananas into the ten pockets of Beaker's woven basket; a teen number on Tower Cliffs
 * fills Atlas's wooden crates with nuts, one crate per ten. All gesture, keyboard and
 * answer logic lives in the runtime + stage; this component only supplies the decor
 * and the Done button.
 *
 * The Wave 1a kinds on the same board:
 *   Firefly Count (scatter)    fireflies wait in a dusk meadow beside a jar; each tap sends one
 *                              into the jar's ten-frame, where it glows (a counting aid, not graded).
 *                              The child then picks the numeral on {@link NumberChoice} (Beaker says
 *                              it when it is picked by pointer, `audio/numerals.ts`), and Done
 *                              commits that numeral.
 *   One More Banana (fill_to)  Sage's basket starts with bananas the child may take out; Done
 *                              commits the whole basket.
 *   Hop On the Log (join)      frogs already on Zen's log stay put (locked); the frogs in the pond
 *                              hop on; Done commits every frog on the log.
 *
 * CPA tiers (from `cpaLevel`, else the authored `activity.cpa`, kept to the kind's own tiers):
 *   concrete  — bananas into a basket (nuts into crates for teen numbers), fireflies, frogs;
 *   pictorial — the same cells and moves drawn as dots in an ink-outlined frame;
 *   abstract  — the sentence only ("5 + 2 = ?", "4 + 1 = ?") on the {@link AbstractPad}.
 * A scattered count has no sentence (`KIND_TIERS` stops it at pictorial), so an abstract request
 * draws it pictorially. The board is keyed on the tier, so a tier change (progression, a fallback
 * after misses, "Show me with ...") builds a fresh scene at the new tier.
 *
 * `testHarness` is kept for API compatibility with the earlier Pixi build (it forced
 * the DOM path); the stage is DOM/SVG only now, so it has no effect.
 */

import { useState, type ReactNode } from "react";
import type { RendererProps } from "../player/kernel";
import type { ActivityOf } from "../core/types";
import { clampTier } from "../core/kind";
import { useInteraction, type UseInteractionResult } from "../interaction/useInteraction";
import { buildTenFrameScene, CHAIN, chainCellCenter, chainSize, meadowBox, trayBox } from "../scenes/tenFrameScene";
import type { SceneTier } from "../scenes/tier";
import type { Bounds } from "../game/Stage";
import { canvasSize, cellLayout, CELL, CELLS_PER_FRAME, GAP, PAD, ROWS } from "./layout";
import { PALETTE } from "../game/palette";
import Stage from "../game/Stage";
import DoneButton from "../game/DoneButton";
import AbstractPad from "./AbstractPad";
import NumberChoice from "./NumberChoice";
import { BasketFrame, CrateFrame, MonkeyBranch } from "../game/boards";
import { DuskMeadow, FireflyGlows, FireflyJar, FrogLog, FrogPond, PlainScatterBox } from "../game/decor/tenFrame";
import { guideFor } from "../game/guides";
import { speakNumeral } from "../audio/numerals";

const INK = PALETTE.ink;

export interface TenFrameProps extends RendererProps {
  /** Kept for API compatibility; the stage is always the DOM/SVG path. */
  testHarness?: boolean;
}

export default function TenFrame(props: TenFrameProps) {
  const level = clampTier(props.activity, props.cpaLevel ?? props.activity.cpa);
  return (
    <div data-testid="ten-frame" data-tier={level} data-variant={props.activity.variant ?? "default"}>
      {level === "abstract" ? <AbstractPad {...props} /> : <TenFrameBoard key={level} {...props} tier={level} />}
    </div>
  );
}

/** One frame's drawn box (the basket, crate, jar or pictorial outline around ten spaces). */
function frameBox(frame: number, width: number) {
  return {
    x: 2,
    y: cellLayout(frame * CELLS_PER_FRAME).y - PAD / 2 - 2,
    w: width - 4,
    h: ROWS * CELL + (ROWS - 1) * GAP + PAD + 4,
  };
}

/** An ink-outlined white box: the pictorial tier's frame. */
function PlainFrame({ x, y, w, h }: Bounds) {
  return <rect x={x} y={y} width={w} height={h} rx={6} fill="#ffffff" stroke={INK} strokeWidth={2.5} />;
}

/** What a board shows around its spaces, and how it is named for a screen reader. */
interface Look {
  label: string;
  decor: ReactNode;
  decorBounds: Bounds;
}

type TenFrameActivity = ActivityOf<"ten_frame_build">;

/** The legacy basket, crate and monkey-chain boards. */
function basketLook(activity: TenFrameActivity, tier: SceneTier): Look {
  const { frames } = activity;
  const { width, height } = canvasSize(frames);
  const pictorial = tier === "pictorial";
  if (activity.layout === "chain" && frames === 1) {
    return {
      label: pictorial
        ? "Two columns of five spaces, and dots to put in them"
        : "A branch with two chains of five hooks, and little monkeys to hook on",
      decor: pictorial ? (
        <g>
          {[0, 1].map((c) => {
            const top = chainCellCenter(c * 5);
            return <rect key={c} x={top.x - CELL / 2 - 6} y={top.y - CELL / 2 - 6} width={CELL + 12} height={5 * CHAIN.link + 8} rx={6} fill="#ffffff" stroke={INK} strokeWidth={2.5} />;
          })}
        </g>
      ) : (
        <g>
          <MonkeyBranch x0={chainCellCenter(0).x - CELL / 2} x1={chainCellCenter(5).x + CELL / 2} y={CHAIN.top - 18} />
        </g>
      ),
      decorBounds: { x: -60, y: 0, w: chainSize().width + 120, h: chainSize().height },
    };
  }
  return {
    label: pictorial
      ? frames === 2
        ? "Two ten-frames with ten spaces each, and dots to put in them"
        : "Ten-frame with ten spaces, and dots to put in it"
      : frames === 2
        ? "Two nut crates with ten spaces each, and nuts to put in them"
        : "Banana basket with ten spaces, and bananas to put in it",
    // one frame per ten, so a teen number reads as "a full ten and some more"
    decor: (
      <g>
        {Array.from({ length: frames }, (_, f) => {
          const box = frameBox(f, width);
          if (pictorial) return <PlainFrame key={f} {...box} />;
          return frames === 2 ? <CrateFrame key={f} {...box} /> : <BasketFrame key={f} {...box} />;
        })}
      </g>
    ),
    decorBounds: { x: 0, y: 0, w: width, h: height },
  };
}

/** Firefly Count: the jar (a glow round each space a firefly sits in) beside the dusk meadow. */
function fireflyLook(interaction: UseInteractionResult, tier: SceneTier): Look {
  const { width, height } = canvasSize(1);
  const jar = frameBox(0, width);
  const meadow = meadowBox();
  const lit = interaction.scene.snaps.filter((s) => s.occupants.length > 0).map((s) => s.pos);
  const pictorial = tier === "pictorial";
  return {
    label: pictorial
      ? "Ten-frame with ten spaces, and dots beside it to count"
      : "A jar with ten spaces, and fireflies in the meadow to count",
    decor: pictorial ? (
      <g>
        <PlainFrame {...jar} />
        <PlainScatterBox {...meadow} />
      </g>
    ) : (
      <g>
        <FireflyJar {...jar} />
        <FireflyGlows at={lit} r={CELL * 0.62} />
        <DuskMeadow {...meadow} />
      </g>
    ),
    decorBounds: { x: 0, y: -14, w: meadow.x + meadow.w, h: Math.max(height, meadow.h) + 14 },
  };
}

/**
 * One More Banana: Sage's basket, one per ten, bananas at any size (dots when drawn). The bounds take
 * in the whole tray ({@link trayBox}): the bananas already in the basket have their homes at the tray's
 * end, which the stage would not otherwise fit, so one taken out would land below the board.
 */
function oneMoreLook(activity: TenFrameActivity, tier: SceneTier): Look {
  const { frames } = activity;
  const { width, height } = canvasSize(frames);
  const tray = trayBox(frames);
  const pictorial = tier === "pictorial";
  return {
    label: pictorial
      ? frames === 2
        ? "Two ten-frames with ten spaces each, some dots already in them, and dots to add"
        : "Ten-frame with ten spaces, some dots already in it, and dots to add"
      : frames === 2
        ? "Two banana baskets with ten spaces each, some bananas already in them, and bananas to add"
        : "Banana basket with ten spaces, some bananas already in it, and bananas to add",
    decor: (
      <g>
        {Array.from({ length: frames }, (_, f) => {
          const box = frameBox(f, width);
          return pictorial ? <PlainFrame key={f} {...box} /> : <BasketFrame key={f} {...box} />;
        })}
      </g>
    ),
    decorBounds: { x: 0, y: 0, w: width, h: Math.max(height, tray.y + tray.h) },
  };
}

/** Hop On the Log: Zen's log under the spaces, and the pond the waiting frogs sit in. */
function hopOnLook(activity: TenFrameActivity, tier: SceneTier): Look {
  const { width, height } = canvasSize(1);
  // An empty space on the top row puts a frog on the pond's second row (scenes/tenFrameScene buildPond).
  const twoRows = (activity.prefill ?? 0) < 5;
  const pond = { x: 2, y: height + 4, w: width - 4, h: twoRows ? 112 : 58 };
  const log = { ...frameBox(0, width), x: -10, w: width + 20 };
  const pictorial = tier === "pictorial";
  return {
    label: pictorial
      ? "Ten-frame with ten spaces, some already filled, and dots to add"
      : "A log with ten spaces, some frogs already on it, and frogs in the pond to add",
    decor: pictorial ? (
      <PlainFrame {...frameBox(0, width)} />
    ) : (
      <g>
        <FrogPond {...pond} />
        <FrogLog {...log} />
      </g>
    ),
    decorBounds: { x: log.x, y: 0, w: log.w, h: pond.y + pond.h },
  };
}

function TenFrameBoard({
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
}: TenFrameProps & { tier: SceneTier }) {
  const interaction = useInteraction(() => buildTenFrameScene(activity, tier), onAnswer, {
    reducedMotion,
    calmMode,
    onEvent: onSceneEvent,
  });
  const [chosen, setChosen] = useState<number | null>(null);
  if (activity.type !== "ten_frame_build") throw new Error(`TenFrame received a ${activity.type} activity`);
  const scatter = activity.variant === "scatter";
  const look =
    activity.variant === "scatter"
      ? fireflyLook(interaction, tier)
      : activity.variant === "fill_to"
        ? oneMoreLook(activity, tier)
        : activity.variant === "join"
          ? hopOnLook(activity, tier)
          : basketLook(activity, tier);

  // Firefly Count commits the numeral picked, not the board; every other kind commits the board.
  const done = scatter
    ? () => (chosen !== null ? onAnswer({ kind: "count", value: chosen }) : onUntouchedDone?.())
    : interaction.touched || !onUntouchedDone
      ? interaction.commit
      : onUntouchedDone;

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
        label={look.label}
        decor={look.decor}
        decorBounds={look.decorBounds}
      />
      {scatter ? (
        // The numerals and Done side by side, so the board keeps its height on a sideways phone; on a
        // wide screen they sit to the right, clear of the guide's and Newton's bubbles in the corner.
        // On a sideways phone the guide (and Newton, after a miss) stand in the bottom-left corner, over
        // anything there, and the row is too wide to start right of them. So the numerals go to the
        // right edge and Done sits to their left at the top of the row, above the guide's head: nothing
        // the child taps is ever under the corner. In the DOM the numerals still come first (choose,
        // then Done), so Tab order follows the task.
        <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-1 pt-3 short:flex-row-reverse short:flex-nowrap short:items-start short:justify-start short:gap-x-4 short:pt-1 lg:justify-end lg:pr-[4%]">
          <NumberChoice
            max={10}
            value={chosen}
            onChange={setChosen}
            // A numeral picked by pointer is said in the guide's voice; an arrow key never speaks (a
            // screen reader already reads the choice it moves to).
            onChoose={(n, via) => {
              if (via === "pointer") speakNumeral(n, guideFor(activity));
            }}
            legend={tier === "pictorial" ? "How many dots?" : "How many fireflies?"}
            disabled={celebrating}
          />
          {/* DoneButton pads its own top; on a sideways phone that would lower it into the corner. */}
          <div className="short:-mt-2">
            <DoneButton testId="tenframe-done" onClick={done} disabled={celebrating || (chosen === null && !onUntouchedDone)} />
          </div>
        </div>
      ) : (
        <DoneButton testId="tenframe-done" onClick={done} disabled={celebrating} />
      )}
    </>
  );
}
