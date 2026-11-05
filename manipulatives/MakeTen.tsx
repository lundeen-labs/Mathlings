/**
 * The make-ten family, three boards on one stage and runtime (the answer counts only the pieces
 * the child added; see makeTenScene):
 *
 *   Make Ten (Lily Pond)        Rhythm's bamboo raft starts with `addend` coconuts already aboard
 *                               (locked: dashed, lighter, not movable); the child adds the complement.
 *   Coconut Spill (Hammock Hollow)  two of Zen's coconut shells holding `whole` spaces in all: the
 *                               first shell holds `addend` coconuts, and the child puts the rest
 *                               (the spilled coconuts) in the second shell.
 *   Under the Leaf              a basket of `addend` bananas and a big leaf the rest hide under; the
 *                               child puts as many bananas on the leaf as are hiding.
 *
 * The two-part boards show "N in all" above them, so the whole stays on screen.
 *
 * CPA tiers (from `cpaLevel`, else the authored `activity.cpa`):
 *   concrete  — coconuts and bananas in the story's containers;
 *   pictorial — the same cells and moves drawn as dots in ink-outlined containers;
 *   abstract  — the sentence only ("6 + ? = 10", "8 = 5 + ?") on the {@link AbstractPad}.
 * The board is keyed on the tier, so a tier change builds a fresh scene.
 */

import type { ReactNode } from "react"; // type for the drawn decor
import type { RendererProps } from "../player/kernel";
import { useInteraction } from "../interaction/useInteraction";
import { buildMakeTenScene, makeTenLayout, type MakeTenLayout } from "../scenes/makeTenScene"; // scene builder and board geometry for the make-ten family
import type { SceneTier } from "../scenes/tier";
import { wholeOf } from "../core/answerKey"; // the whole the two parts make, defined once
import type { Activity } from "../core/types"; // type of the activity the labels read
import Stage from "../game/Stage";
import DoneButton from "../game/DoneButton";
import AbstractPad from "./AbstractPad";
import { BasketFrame, RaftFrame } from "../game/boards"; // the raft and basket boards
import { CoconutShell, PictorialBasket, WholeSign } from "../game/art"; // the coconut shell, ink basket and whole-sign drawings
import { PALETTE } from "../game/palette";

export interface MakeTenProps extends RendererProps {
  /** Kept for API compatibility; the stage is always the DOM/SVG path. */
  testHarness?: boolean;
}

export default function MakeTen(props: MakeTenProps) {
  const level = props.cpaLevel ?? props.activity.cpa;
  return (
    <div data-testid="make-ten" data-tier={level}>
      {level === "abstract" ? <AbstractPad {...props} /> : <MakeTenBoard key={level} {...props} tier={level} />}
    </div>
  );
}

/**
 * The play area's accessible name: what is on the board, in the story's words or the marks' words,
 * with the item's own known numbers. Inputs: the item, its layout and whether it is drawn as marks.
 * Returns the sentence; the missing part is never in it.
 */
function boardLabel(activity: Activity, layout: MakeTenLayout, pictorial: boolean): string {
  if (activity.type !== "make_ten") return ""; // the renderer only plays make-ten items
  const a = activity.addend; // the part already there
  const whole = wholeOf(activity); // how many in all
  switch (layout.board) { // pick the label by board
    case "raft": // raft board
      return pictorial // marks or story wording
        // marks: a ten-frame with some spaces filled and dots to add
        ? "Ten-frame with ten spaces, some already filled, and dots to add"
        // story: a bamboo raft with coconuts aboard and coconuts to add
        : "Bamboo raft with ten spaces, some coconuts already on it, and coconuts to add";
    case "shells": // two-shell board
      return pictorial // marks or story wording
        // marks: two shells, the first holding the known part, dots for the second
        ? `Two shells with ${whole} spaces in all: ${a} filled in the first shell, and dots to put in the second shell`
        // story: two coconut shells, the spilled coconuts go in the second
        : `Two coconut shells with ${whole} spaces in all: ${a} in the first shell, and the spilled coconuts to put in the second shell`;
    case "leaf": // leaf board
      return pictorial // marks or story wording
        // marks: the total, the dots in the basket, and dots to put on the leaf
        ? `${whole} in all: ${a} dots in the basket, a leaf the rest hide under, and dots to put on the leaf`
        // story: the total, the bananas in the basket, and bananas to put on the leaf
        : `${whole} bananas in all: ${a} in the basket, a big leaf the rest hide under, and bananas to put on the leaf`;
  }
}

/**
 * What is drawn under the slots and pieces: the raft (or an ink ten-frame), the two coconut shells,
 * or the basket (the leaf is the leaf snap's own art), plus the "N in all" line on the two-part
 * boards. Inputs: the item, its layout and whether it is drawn as marks. Returns the SVG, in scene px.
 */
function boardDecor(activity: Activity, layout: MakeTenLayout, pictorial: boolean): ReactNode {
  const { bounds } = layout; // the board's box
  if (layout.board === "raft") { // raft board draws a frame under the slots
    return pictorial ? ( // ink frame for marks, raft for the story
      // a plain ink-outlined frame sized to the board
      <rect x={2} y={2} width={bounds.w - 4} height={bounds.h - 4} rx={6} fill="#ffffff" stroke={PALETTE.ink} strokeWidth={2.5} />
    ) : ( // story tier branch
      // the bamboo raft sized to the board
      <RaftFrame x={2} y={2} w={bounds.w - 4} h={bounds.h - 4} />
    );
  }
  const whole = activity.type === "make_ten" ? wholeOf(activity) : 0; // how many in all
  return ( // two-part boards: group of containers and the total sign
    // group holding the containers and the sign
    <g>
      {/* one container per part of the board */}
      {layout.parts.map((p) =>
        layout.board === "shells" ? ( // shells board draws coconut shells
          <CoconutShell key={`${p.x}-${p.y}`} x={p.x} y={p.y} w={p.w} h={p.h} pictorial={pictorial} /> // Zen's two shells
        ) : pictorial ? ( // marks draw an ink basket
          <PictorialBasket key={`${p.x}-${p.y}`} x={p.x} y={p.y} w={p.w} h={p.h} /> // the basket as an ink drawing
        ) : ( // story draws the woven basket
          <BasketFrame key={`${p.x}-${p.y}`} x={p.x} y={p.y} w={p.w} h={p.h} /> // the woven basket of bananas you can see
        ),
      )}
      {/* the total sign, only on boards that have one */}
      {layout.sign !== null && <WholeSign x={layout.sign.x} y={layout.sign.y} whole={whole} />}
    </g>
  );
}

function MakeTenBoard({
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
}: MakeTenProps & { tier: SceneTier }) {
  const interaction = useInteraction(() => buildMakeTenScene(activity, tier), onAnswer, {
    reducedMotion,
    calmMode,
    onEvent: onSceneEvent,
  });
  const layout = makeTenLayout(activity); // which board, and where its parts are (the scene's own geometry)
  const pictorial = tier === "pictorial";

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
        label={boardLabel(activity, layout, pictorial)} // what is on the board, with its known numbers
        decor={boardDecor(activity, layout, pictorial)} // the raft, the shells or the basket, and the sign
        decorBounds={layout.bounds} // the drawings' box, unioned into the fitted bounds
      />
      <DoneButton testId="maketen-done" onClick={interaction.touched || !onUntouchedDone ? interaction.commit : onUntouchedDone} disabled={celebrating} />
    </>
  );
}
