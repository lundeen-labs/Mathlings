/**
 * Make-ten on Lily Pond: Rhythm's bamboo raft starts with `addend` coconuts already
 * aboard (locked: dashed, lighter, not movable); the child adds the complement. Same
 * stage + runtime as the ten-frame; the answer counts only the pieces the child added
 * (see makeTenScene).
 *
 * CPA tiers (from `cpaLevel`, else the authored `activity.cpa`):
 *   concrete  — coconuts onto a raft with ten spaces;
 *   pictorial — the same cells and moves drawn as dots in an ink-outlined frame;
 *   abstract  — the sentence only ("6 + ? = 10") on the {@link AbstractPad}.
 * The board is keyed on the tier, so a tier change builds a fresh scene.
 *
 * The family's number-bond kinds at Hammock Hollow play on boards of their own (drawn by
 * `game/decor/makeTen.tsx`):
 *   Under the Leaf — the bananas in sight on a mat, a leaf, and bananas to put on the leaf for the ones
 *                    hiding under it; abstract "8 = 5 + ?" on the pad;
 *   Coconut Spill  — two half shells holding the shown split and the sand below; the child moves the
 *                    coconuts to make the whole another way (concrete and pictorial only).
 */

import type { RendererProps } from "../player/kernel";
import type { Scene } from "../interaction/scene";
import { resolveSnap } from "../interaction/snap";
import { useInteraction } from "../interaction/useInteraction";
import {
  buildMakeTenScene,
  LEAF_CENTER,
  LEAF_ID,
  leafSupply,
  leafTrayBox,
  sandBox,
  seenPosition,
  SHELL_CENTERS,
  SHELL_LEFT,
  SHELL_RIGHT,
  ZONE,
} from "../scenes/makeTenScene";
import type { SceneTier } from "../scenes/tier";
import { CELL, canvasSize } from "./layout";
import Stage from "../game/Stage";
import DoneButton from "../game/DoneButton";
import AbstractPad from "./AbstractPad";
import { RaftFrame } from "../game/boards";
import { LeafBoard, leafSize, ShellsBoard, storeBox } from "../game/decor/makeTen";
import { PALETTE } from "../game/palette";

export interface MakeTenProps extends RendererProps {
  /** Kept for API compatibility; the stage is always the DOM/SVG path. */
  testHarness?: boolean;
}

export default function MakeTen(props: MakeTenProps) {
  const level = props.cpaLevel ?? props.activity.cpa;
  return (
    <div data-testid="make-ten" data-tier={level} data-variant={props.activity.variant ?? "default"}>
      {level === "abstract" ? <AbstractPad {...props} /> : <MakeTenBoard key={level} {...props} tier={level} />}
    </div>
  );
}

/**
 * Whether a free piece is held where a release would drop it into `snapId` (the decor's drop glow;
 * the Stage glows only the slots it draws itself). Pieces at rest sit outside every zone's magnet.
 */
function heldOver(scene: Scene, snapId: string): boolean {
  for (const e of scene.entities.values()) {
    if (e.draggable && e.occupies === null && resolveSnap(scene, e).snapId === snapId) return true;
  }
  return false;
}

function MakeTenBoard(props: MakeTenProps & { tier: SceneTier }) {
  const {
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
  } = props;
  const interaction = useInteraction(() => buildMakeTenScene(activity, tier), onAnswer, {
    reducedMotion,
    calmMode,
    onEvent: onSceneEvent,
  });
  const { scene } = interaction;
  const pictorial = tier === "pictorial";
  const variant = activity.type === "make_ten" ? activity.variant : undefined;
  const whole = activity.type === "make_ten" ? (activity.whole ?? 10) : 10;
  const addend = activity.type === "make_ten" ? activity.addend : 0;

  let label: string;
  let decor: React.ReactNode;
  let decorBounds: { x: number; y: number; w: number; h: number };
  let aside: React.ReactNode = null;
  if (variant === "hidden") {
    const noun = pictorial ? "dots" : "bananas";
    const seenNoun = addend === 1 ? noun.slice(0, -1) : noun; // "1 banana", "5 bananas"
    const last = seenPosition(Math.min(addend, 5) - 1);
    const rows = addend > 5 ? 2 : 1;
    const seen = { x: 2, y: 2, w: last.x + CELL / 2 + 10, h: rows * (CELL + 8) + 12 };
    label = `${addend} ${seenNoun} you can see, a leaf with some hiding under it, and a basket of ${noun} to put on the leaf`;
    const blade = leafSize(ZONE);
    const store = leafTrayBox(leafSupply(whole));
    decor = <LeafBoard seen={seen} leaf={LEAF_CENTER} zone={ZONE} store={store} pictorial={pictorial} hot={heldOver(scene, LEAF_ID)} />;
    // The leaf and the basket below it (the tray's pieces are measured by the Stage; the basket reaches past them).
    const basket = storeBox(store);
    const top = LEAF_CENTER.y - blade.h / 2 - 6;
    const right = Math.max(LEAF_CENTER.x + blade.w / 2 + 10, basket.x + basket.w);
    decorBounds = { x: 0, y: top, w: right, h: basket.y + basket.h + 4 - top };
    // The pieces in sight are drawn, not buttons, so their count is said in words.
    aside = (
      <p data-testid="hidden-seen" className="sr-only">
        You can see {addend} {seenNoun}. There are {whole} in all.
      </p>
    );
  } else if (variant === "spill") {
    const sand = sandBox(whole);
    const noun = pictorial ? "dots" : "coconuts";
    label = pictorial
      ? `Two groups with ${whole} dots in all, and space below for dots taken out`
      : `Two coconut shells with ${whole} coconuts in all, and sand below for coconuts taken out`;
    decor = (
      <ShellsBoard
        shells={[SHELL_CENTERS[SHELL_LEFT], SHELL_CENTERS[SHELL_RIGHT]]}
        zone={ZONE}
        sand={sand}
        pictorial={pictorial}
        hot={[heldOver(scene, SHELL_LEFT), heldOver(scene, SHELL_RIGHT)]}
      />
    );
    // The shells, and the sand's rows under the right one (its patch reaches 34 past the spots' centres).
    decorBounds = { x: 0, y: 0, w: Math.max(SHELL_CENTERS[SHELL_RIGHT].x + ZONE.w / 2, sand.x1 + 34) + 24, h: sand.y1 + 44 };
    aside = (
      <p data-testid="spill-total" className="sr-only">
        {whole} {noun} in all.
      </p>
    );
  } else {
    const { width, height } = canvasSize(1);
    label = pictorial
      ? "Ten-frame with ten spaces, some already filled, and dots to add"
      : "Bamboo raft with ten spaces, some coconuts already on it, and coconuts to add";
    decor = pictorial ? (
      <rect x={2} y={2} width={width - 4} height={height - 4} rx={6} fill="#ffffff" stroke={PALETTE.ink} strokeWidth={2.5} />
    ) : (
      <RaftFrame x={2} y={2} w={width - 4} h={height - 4} />
    );
    decorBounds = { x: 0, y: 0, w: width, h: height };
  }

  return (
    <>
      {aside}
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
        decor={decor}
        decorBounds={decorBounds}
      />
      <DoneButton testId="maketen-done" onClick={interaction.touched || !onUntouchedDone ? interaction.commit : onUntouchedDone} disabled={celebrating} />
    </>
  );
}
