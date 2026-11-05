/**
 * Ten-frame manipulative — the reference adapter. It builds the ten-frame
 * {@link Scene} ({@link buildTenFrameScene}), binds it with {@link useInteraction},
 * and plays it on the shared {@link Stage}: in Banana Grove the child drags (or taps)
 * bananas into the ten pockets of Beaker's woven basket; a teen number on Tower Cliffs
 * fills Atlas's wooden crates with nuts, one crate per ten. All gesture, keyboard and
 * answer logic lives in the runtime + stage; this component only supplies the decor
 * and the Done button.
 *
 * The curriculum's ten-frame kinds play on the same frame with their own board:
 *   Firefly Count    fireflies scattered over a meadow, flown into a glass jar;
 *   One More Banana  the basket opens with bananas in it, and one comes out or goes in;
 *   Hop On the Log   frogs sit on Zen's log (they stay) and more hop on from the bank;
 *   Hop Off the Log  frogs sit on Zen's log and some hop off into the pond below.
 *
 * CPA tiers (from `cpaLevel`, else the authored `activity.cpa`):
 *   concrete  — bananas into a basket (nuts into crates for teen numbers);
 *   pictorial — the same cells and moves drawn as dots in an ink-outlined frame;
 *   abstract  — the sentence only ("5 + 2 = ?") on the {@link AbstractPad}.
 * The board is keyed on the tier, so a tier change (progression, a fallback after
 * misses, "Show me with blocks") builds a fresh scene at the new tier.
 *
 * `testHarness` is kept for API compatibility with the earlier Pixi build (it forced
 * the DOM path); the stage is DOM/SVG only now, so it has no effect.
 */

import type { ReactNode } from "react"; // type for the optional decor nodes the frame art returns
import type { Activity } from "../core/types"; // type of the activity that picks the board
import type { RendererProps } from "../player/kernel";
import { useInteraction } from "../interaction/useInteraction";
import { // scene builder and layout helpers for the ten-frame, chain and pond boards
  buildTenFrameScene, // builds the scene for an activity at a tier
  CHAIN, // layout constants of the monkey chain
  chainCellCenter, // centre of one chain cell
  chainSize, // pixel size of the chain board
  frameExtraBounds, // extra box a board draws outside the frame (the pond)
  homePhrase, // spoken name of where a piece goes home
  pondBounds, // box of the pond under the log
  pondSpot, // spot of one lily pad
  removesPieces, // true when the item takes pieces away
  scatterSpot, // spot of one scattered firefly
} from "../scenes/tenFrameScene";
import type { SceneTier } from "../scenes/tier";
import { canvasSize, cellLayout, CELL, CELLS_PER_FRAME, GAP, PAD, ROWS } from "./layout";
import { PALETTE } from "../game/palette";

const INK = PALETTE.ink;
import Stage, { type Bounds } from "../game/Stage";
import DoneButton from "../game/DoneButton";
import AbstractPad from "./AbstractPad";
import { BasketFrame, CrateFrame, FireflyJar, GrassPatch, LogFrame, MonkeyBranch, PondWater } from "../game/boards"; // the drawn boards: basket, crates, jar, grass, log, monkey branch and pond water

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

/** Which board a ten-frame item is drawn as. */
type FrameBoard = "chain" | "jar" | "log" | "pond" | "filled" | "basket" | "crate";

/**
 * The board an item is played on. Input: the item. Returns the jar for Firefly Count, Zen's log
 * (with the bank) for Hop On, Zen's log over the pond for Hop Off, the chains for Barrel of Monkeys,
 * Beaker's basket with bananas already in it for One More Banana, the crates for two frames and
 * Beaker's empty basket otherwise.
 */
function frameBoard(activity: Activity): FrameBoard {
  if (activity.type !== "ten_frame_build") return "basket"; // the renderer only plays ten-frame items
  if (activity.layout === "chain" && activity.frames === 1) return "chain"; // Barrel of Monkeys
  if (activity.layout === "scatter" && activity.frames === 1) return "jar"; // Firefly Count
  if (activity.variant === "join") return "log"; // Hop On the Log
  if (activity.variant === "separate") return "pond"; // Hop Off the Log
  if (activity.variant === "fill_to") return "filled"; // One More Banana: the basket opens with bananas in it
  return activity.frames === 2 ? "crate" : "basket"; // teen crates, or the basket
}

/**
 * The play area's accessible name. Inputs: the board and whether it is drawn as plain marks.
 * Returns a sentence that says what is on screen, in the story's words or the marks' words.
 */
function boardLabel(board: FrameBoard, pictorial: boolean): string {
  switch (board) { // pick the label by board
    case "chain": // monkey chain board
      // describe two columns of five hooks, as plain marks or as a branch with monkeys
      return pictorial ? "Two columns of five spaces, and dots to put in them" : "A branch with two chains of five hooks, and little monkeys to hook on";
    case "jar": // firefly jar board
      // describe a ten-space frame or jar with the pieces scattered around it
      return pictorial ? "Ten-frame with ten spaces, and dots all around it to put in" : "A glass jar with ten spaces, and fireflies all over the meadow to put in it";
    case "log": // frog log board
      // describe the log with some pieces already on it and more waiting on the bank
      return pictorial ? "Ten-frame with ten spaces, some dots already in it, and more dots to put in" : "Zen's log with ten spaces, some frogs already sitting on it, and more frogs on the bank";
    case "pond": // pond board
      // describe the log with pieces on it and a space below to take pieces out to
      return pictorial ? "Ten-frame with ten spaces, dots in it, and a space below to take dots out to" : "Zen's log with ten spaces, frogs sitting on it, and the pond below for frogs to hop into";
    case "filled": // basket that opens already holding bananas
      // describe the frame with some pieces already in it and more beside it
      return pictorial ? "Ten-frame with ten spaces, some dots already in it, and more dots beside it" : "Banana basket with ten spaces, some bananas already in it, and more bananas beside it";
    case "crate": // two-crate board for teen numbers
      // describe two frames of ten spaces each
      return pictorial ? "Two ten-frames with ten spaces each, and dots to put in them" : "Two nut crates with ten spaces each, and nuts to put in them";
    case "basket": // single basket board
      // describe the empty ten-space frame with pieces to put in it
      return pictorial ? "Ten-frame with ten spaces, and dots to put in it" : "Banana basket with ten spaces, and bananas to put in it";
  }
}

/**
 * The scene-space box of a frame's drawing (the jar, the log, the basket, one crate). Inputs: which
 * frame of a stack and the board's width. Returns the box around that frame's cells.
 */
function frameBox(f: number, width: number): Bounds {
  return { // return the frame's box in scene pixels
    x: 2, // a hair inside the cells' left edge
    y: cellLayout(f * CELLS_PER_FRAME).y - PAD / 2 - 2, // just above the frame's first row
    w: width - 4, // the frame's full width
    h: ROWS * CELL + (ROWS - 1) * GAP + PAD + 4, // two rows of cells and their padding
  };
}

/**
 * The patch of ground a set of waiting pieces sits on (the meadow, the bank). Input: the centres of
 * the pieces. Returns a box around them with room for their bodies and a grass margin.
 */
function groundUnder(points: ReadonlyArray<{ x: number; y: number }>): Bounds {
  const margin = 40; // a piece's radius plus some grass
  const xs = points.map((p) => p.x); // every piece's x
  const ys = points.map((p) => p.y); // every piece's y
  const x = Math.min(...xs) - margin; // left edge
  const y = Math.min(...ys) - margin; // top edge
  return { x, y, w: Math.max(...xs) + margin - x, h: Math.max(...ys) + margin - y }; // return the box around the points, grown by the margin
}

/** The smallest box holding both boxes. Inputs: two boxes in scene px. Returns their union. */
function union(a: Bounds, b: Bounds): Bounds {
  const x = Math.min(a.x, b.x); // left of both
  const y = Math.min(a.y, b.y); // top of both
  return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y }; // return the box that covers both boxes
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
  const frames = activity.type === "ten_frame_build" ? activity.frames : 1;
  const { width, height } = canvasSize(frames);
  const pictorial = tier === "pictorial";
  const board = frameBoard(activity); // which board to draw
  const chain = board === "chain"; // true when this item is the monkey chain

  // Where the pieces that are not on the frame wait, so the ground is drawn under them.
  const scattered = board === "jar" && activity.type === "ten_frame_build" ? Array.from({ length: activity.target }, (_, i) => scatterSpot(i)) : []; // the meadow's fireflies
  const bank = board === "log" // the frogs' waiting spots on the bank (each piece's tray origin)
    ? [...interaction.scene.entities.values()] // start from every piece in the scene
        .filter((e) => e.draggable) // the frogs the child moves, not the ones that stay
        .map((e) => (typeof e.data?._originX === "number" && typeof e.data?._originY === "number" ? { x: e.data._originX, y: e.data._originY } : e.pos)) // where each one waits
    : []; // no bank when this is not the log board
  const pads = board === "pond" ? Array.from({ length: CELLS_PER_FRAME }, (_, i) => pondSpot(i)) : []; // a lily pad per frog

  /** The drawing of frame `f` of the stack, by board and tier. Returns its SVG. */
  const frameArt = (f: number): ReactNode => {
    const box = frameBox(f, width); // the frame's box
    if (pictorial) return <rect key={f} {...box} width={box.w} height={box.h} rx={6} fill="#ffffff" stroke={INK} strokeWidth={2.5} />; // a plain ink frame
    if (board === "jar") return <FireflyJar key={f} {...box} />; // the firefly jar
    if (board === "log" || board === "pond") return <LogFrame key={f} {...box} />; // Zen's log
    return frames === 2 ? <CrateFrame key={f} {...box} /> : <BasketFrame key={f} {...box} />; // crates or the basket
  };

  /** The ground off the frame: the meadow, the bank or the pond (a dashed outline at the pictorial tier). Returns its SVG or null. */
  const groundArt = (): ReactNode => {
    if (board === "pond") { // the pond board has water, not grass
      const pond = pondBounds(); // the water under the log
      return pictorial ? ( // dashed outline for marks, water for the story
        // where the dots taken out go
        <rect x={pond.x} y={pond.y} width={pond.w} height={pond.h} rx={18} fill="none" stroke={INK} strokeWidth={2} strokeDasharray="8 6" />
      ) : ( // story tier branch
        // draw the pond water with its lily pads
        <PondWater {...pond} pads={pads} />
      );
    }
    if (pictorial) return null; // marks need no ground
    if (board === "jar" && scattered.length > 0) return <GrassPatch {...groundUnder(scattered)} />; // the fireflies' meadow
    if (board === "log" && bank.length > 0) return <GrassPatch {...groundUnder(bank)} />; // the frogs' bank
    return null; // the basket's tray sits on the board
  };

  const frameBounds: Bounds = chain ? { x: -60, y: 0, w: chainSize().width + 120, h: chainSize().height } : { x: 0, y: 0, w: width, h: height }; // the frame itself
  const extra = frameExtraBounds(activity); // the pond, which no piece starts in
  const fitted: Bounds = extra === null ? frameBounds : union(frameBounds, extra); // the whole drawing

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
        homePhrase={homePhrase(activity)} // "in the pond", "back in the meadow"
        demoRemoves={removesPieces(activity)} // the guide shows a piece coming off on Hop Off and one less
        label={boardLabel(board, pictorial)} // accessible name for the play area
        decor={
          chain ? (
            <g>
              {pictorial ? (
                [0, 1].map((c) => {
                  const top = chainCellCenter(c * 5);
                  return <rect key={c} x={top.x - CELL / 2 - 6} y={top.y - CELL / 2 - 6} width={CELL + 12} height={5 * CHAIN.link + 8} rx={6} fill="#ffffff" stroke={INK} strokeWidth={2.5} />;
                })
              ) : (
                <MonkeyBranch x0={chainCellCenter(0).x - CELL / 2} x1={chainCellCenter(5).x + CELL / 2} y={CHAIN.top - 18} />
              )}
            </g>
          ) : (
            // group holding the ground and one frame per ten
            <g>
              {/* the ground off the frame (meadow, bank or pond) */}
              {groundArt()}
              {/* one frame per ten, so a teen number reads as "a full ten and some more" */}
              {Array.from({ length: frames }, (_, f) => frameArt(f))}
            </g>
          )
        }
        decorBounds={fitted} // the box the stage fits to the screen
      />
      <DoneButton testId="tenframe-done" onClick={interaction.touched || !onUntouchedDone ? interaction.commit : onUntouchedDone} disabled={celebrating} />
    </>
  );
}
