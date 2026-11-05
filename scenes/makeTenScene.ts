/**
 * Scene builder for the make-ten manipulative — a direct-manipulation port onto
 * the new `interaction/` runtime, copied structurally from {@link buildTenFrameScene}.
 * The make-ten family plays one idea on three boards, chosen by the item's fields
 * ({@link makeTenBoard}):
 *
 *   raft    Make Ten (#26, Lily Pond): ONE 2×5 ten-frame with `addend` locked
 *           coconuts; the tray holds exactly the complement `10 - addend`.
 *   shells  Coconut Spill (#32, Hammock Hollow): `whole` (3-9) cells in two coconut
 *           shells. The first shell holds the `addend` locked coconuts; the second
 *           shell has exactly `whole - addend` empty spaces, and the tray holds exactly
 *           that many spilled coconuts ("the rest"). The board never shows ten cells.
 *   leaf    Under the Leaf (#33): a basket of exactly `addend` locked bananas (the part
 *           you can see) and one big leaf the rest hide under. The leaf holds up to
 *           `whole` pieces (one hidden space per banana in all), and the tray holds
 *           `whole` bananas, so the child has to work out how many hide (the
 *           missing part) instead of emptying a tray of exactly that many. The leaf
 *           is the same size for every item with the same whole, so its size never
 *           gives the hidden number away.
 *
 * Pre-fill model: the first `addend` cells start PRE-FILLED with LOCKED counters —
 * `draggable:false` counter entities that already occupy those capacity-1 cell snaps.
 * Those cells are full, so the child's tray counters can never be dropped there.
 *
 * deriveAnswer counts ONLY the counters the CHILD added, never the locked pre-fills:
 * a locked pre-fill carries `data.locked = 1`, so we count occupied cells whose
 * occupant is a non-locked entity. The result equals the missing part
 * (`missingPart`, `whole - addend`, 10 - addend for Make Ten) exactly when correct —
 * matching `gradeAnswer`'s make_ten check.
 *
 * Geometry reuses `manipulatives/layout.ts` (the shared ten-frame cell size and gaps).
 * The two-part boards export their drawing boxes ({@link makeTenLayout}) so the
 * renderer draws the shells, the basket, the leaf and the "N in all" sign exactly
 * where the scene put the cells (one geometry definition).
 */

import type { Activity, CpaLevel } from "../core/types";
import type { Answer } from "../player/kernel";
import { type Scene, type Entity, type SnapTarget, createScene } from "../interaction/scene";
import { CELL, CELLS_PER_FRAME, GAP, PAD, cellLayout, canvasSize } from "../manipulatives/layout"; // the ten-frame size constants and its cell-layout and canvas-size helpers
import { markSize, sceneTier, type SceneTier } from "./tier";
import { wholeOf } from "../core/answerKey"; // the whole the two parts make, defined once

/** Counter radius — fits comfortably inside a {@link CELL}px cell with margin. */
const COUNTER_R = Math.round(CELL * 0.4); // ~22px for the default 56px cell

/** Magnetic capture radius for a cell (≈¾ of a cell) — same as the ten-frame port. */
const CELL_SNAP_R = Math.round(CELL * 0.75); // ~42px

/** Gap between the bottom of the frame and the tray row of counters. */
const TRAY_GAP = 28;

/** Height of the band above a two-part board where the "N in all" sign hangs (scene px). */
const SIGN_BAND = 50;
/** Space between a shell's (or the basket's, or the leaf's) edge and its cells (scene px). */
const PART_PAD = 14;
/** Space between the two parts of a two-part board (scene px). */
const PART_GAP = 40;
/** Height of one part: two rows of cells and the padding round them (scene px). */
const PART_H = 2 * CELL + GAP + 2 * PART_PAD;

/** The snap id of the leaf drawing on Under the Leaf (a drawn region, never a drop target itself). */
export const LEAF_SNAP_ID = "leaf";

/** Which board a make-ten item is played on: Rhythm's raft of ten, Zen's two shells, or the basket and the leaf. */
export type MakeTenBoard = "raft" | "shells" | "leaf";

/** A box in scene px. */
export interface PartBox {
  x: number; // left edge
  y: number; // top edge
  w: number; // width
  h: number; // height
}

/**
 * Where a make-ten board's drawings go. `parts` are the containers the cells sit in (one raft; the
 * first and second shells; the basket), `leaf` is the leaf's box on Under the Leaf, `sign` the
 * centre of the "N in all" sign on the two-part boards, and `bounds` the box round all of it.
 */
export interface MakeTenLayout {
  board: MakeTenBoard; // which board this is
  parts: PartBox[]; // the containers holding the cells
  leaf: PartBox | null; // the leaf's box, on Under the Leaf only
  sign: { x: number; y: number } | null; // where the "N in all" sign hangs, on the two-part boards
  bounds: PartBox; // the box round every drawing, for the stage's fitted bounds
}

/** Narrow the activity union to the make_ten variant. */
function asMakeTen(activity: Activity): Extract<Activity, { type: "make_ten" }> {
  if (activity.type !== "make_ten") {
    throw new Error(`buildMakeTenScene received a ${activity.type} activity`);
  }
  return activity;
}

/**
 * The board a make-ten item is played on, from its fields. Input: a make-ten item. Returns "leaf"
 * when the missing part is covered (`cover`, Under the Leaf), "raft" when the whole is ten (Make
 * Ten) and "shells" for any other whole (Coconut Spill). No side effects.
 */
export function makeTenBoard(activity: Extract<Activity, { type: "make_ten" }>): MakeTenBoard {
  if (activity.cover === true) return "leaf"; // the hidden part sits under a leaf
  return wholeOf(activity) === 10 ? "raft" : "shells"; // ten is the raft; any other whole is two shells
}

/** Columns a part of `n` cells is laid out in: two rows, top row first, so `ceil(n / 2)` columns (at least 1). */
function partCols(n: number): number {
  return Math.max(1, Math.ceil(n / 2)); // two rows of cells
}

/** Width of a part holding `n` cells, padding included (scene px). */
function partWidth(n: number): number {
  return partCols(n) * (CELL + GAP) - GAP + 2 * PART_PAD; // the cells, the gaps between them and the padding
}

/**
 * The centre of cell `i` of a part of `n` cells drawn in `box`. Cells fill the top row left to right,
 * then the bottom row; a lone cell sits in the middle of the part. Returns the centre in scene px.
 */
function partCellCenter(box: PartBox, n: number, i: number): { x: number; y: number } {
  const cols = partCols(n); // cells per row
  const row = Math.floor(i / cols); // 0 = top row, 1 = bottom row
  const col = i % cols; // position along the row
  const x = box.x + PART_PAD + col * (CELL + GAP) + CELL / 2; // cell centre across
  const y = n === 1 ? box.y + box.h / 2 : box.y + PART_PAD + row * (CELL + GAP) + CELL / 2; // a lone cell is centred
  return { x, y }; // the cell centre
}

/**
 * Where a make-ten board's drawings go (see {@link MakeTenLayout}). Input: a make-ten item. Returns
 * the raft's box for Make Ten, the two shells' boxes for Coconut Spill, and the basket's and the
 * leaf's boxes for Under the Leaf, with the sign centred above the two-part boards. Pure: the scene
 * builder and the renderer both call it, so the drawings sit exactly round the cells.
 */
export function makeTenLayout(activity: Activity): MakeTenLayout {
  const spec = asMakeTen(activity); // a make-ten item
  const board = makeTenBoard(spec); // which board
  if (board === "raft") { // the single ten-frame raft board
    const { width, height } = canvasSize(1); // the one ten-frame
    const raft = { x: 2, y: 2, w: width - 4, h: height - 4 }; // the raft a hair inside the frame's edge
    return { board, parts: [raft], leaf: null, sign: null, bounds: { x: 0, y: 0, w: width, h: height } }; // one raft box filling the frame, no leaf, no sign
  }
  const whole = wholeOf(spec); // how many in all
  const first: PartBox = { x: PAD, y: SIGN_BAND, w: partWidth(spec.addend), h: PART_H }; // the first shell, or the basket
  const secondX = first.x + first.w + PART_GAP; // where the second part starts
  // The second part: the second shell holds the rest; the leaf holds a hidden space for every one in all.
  const secondCells = board === "leaf" ? whole : whole - spec.addend; // cells in the second part
  const second: PartBox = { x: secondX, y: SIGN_BAND, w: partWidth(secondCells), h: PART_H }; // its box
  const right = second.x + second.w + PAD; // the board's right edge
  return { // the shells or leaf layout
    board, // shells or leaf
    parts: board === "leaf" ? [first] : [first, second], // the containers drawn round cells
    leaf: board === "leaf" ? second : null, // the leaf covers the second part
    sign: { x: right / 2, y: SIGN_BAND / 2 }, // centred above both parts
    bounds: { x: 0, y: 0, w: right, h: SIGN_BAND + PART_H + 4 }, // every drawing
  };
}

/**
 * Build the 10 cell snap targets (one drawn ten-frame). Each cell's `pos` is the
 * cell CENTER. The first `addend` cells start with a locked pre-fill counter already
 * listed as the occupant (built in {@link buildPrefills}); the rest start empty.
 */
function buildCells(): SnapTarget[] {
  const cells: SnapTarget[] = [];
  for (let i = 0; i < CELLS_PER_FRAME; i++) {
    const { x, y } = cellLayout(i);
    cells.push({
      id: `cell-${i}`,
      pos: { x: x + CELL / 2, y: y + CELL / 2 },
      radius: CELL_SNAP_R,
      capacity: 1,
      occupants: [],
      accepts: ["counter"],
      a11yLabel: `cell ${i + 1}`,
      size: { w: CELL, h: CELL },
    });
  }
  return cells;
}

/**
 * One capacity-1 cell snap of a two-part board. Inputs: its id, its centre, its spoken name and,
 * for a space under the leaf, the leaf's id (the stage draws no art of its own for it and glows the
 * leaf when it is the drop target). Returns the snap; no side effects.
 */
function partCell(id: string, pos: { x: number; y: number }, label: string, drawnAs?: string): SnapTarget {
  const cell: SnapTarget = { // build the snap record
    id, // "cell-3", "leaf-0"
    pos, // the cell centre
    radius: CELL_SNAP_R, // the same magnet as a ten-frame cell
    capacity: 1, // one piece per space
    occupants: [], // empty until filled
    accepts: ["counter"], // only counters go in
    a11yLabel: label, // "second shell, space 2"
    size: { w: CELL, h: CELL }, // one cell's footprint
  };
  if (drawnAs !== undefined) cell.drawnAs = drawnAs; // a space under the leaf is drawn as the leaf
  return cell; // hand back the snap
}

/**
 * The snaps of a two-part board, in reading order: the first part's `addend` cells (cell-0 …), then
 * the second shell's cells (cell-addend … cell-(whole-1)) or the leaf's hidden spaces (leaf-0 …)
 * followed by the leaf drawing itself. Input: the item and its layout. Returns the snaps; pure.
 */
function buildPartCells(spec: Extract<Activity, { type: "make_ten" }>, layout: MakeTenLayout): SnapTarget[] {
  const whole = wholeOf(spec); // how many in all
  const leafBoard = layout.board === "leaf"; // Under the Leaf, or Coconut Spill
  const firstName = leafBoard ? "basket" : "first shell"; // what the first part is called
  const snaps: SnapTarget[] = []; // the board's snaps
  for (let i = 0; i < spec.addend; i++) { // one space per piece of the known part
    // The known part: one space per piece already there.
    snaps.push(partCell(`cell-${i}`, partCellCenter(layout.parts[0], spec.addend, i), `${firstName}, space ${i + 1}`));
  }
  if (!leafBoard) { // the shell board also has a second shell
    const rest = whole - spec.addend; // the spaces the spilled coconuts go in
    for (let j = 0; j < rest; j++) { // one space per spilled coconut
      // The second shell: exactly the rest, so the two shells hold the whole.
      snaps.push(partCell(`cell-${spec.addend + j}`, partCellCenter(layout.parts[1], rest, j), `second shell, space ${j + 1}`));
    }
    return snaps; // two shells, `whole` spaces in all
  }
  const leaf = layout.leaf!; // the leaf's box (always set on the leaf board)
  for (let j = 0; j < whole; j++) { // one hidden space per piece in all
    // A hidden space under the leaf for each one in all, so the leaf's size never tells the answer.
    snaps.push(partCell(`leaf-${j}`, partCellCenter(leaf, whole, j), `under the leaf, space ${j + 1}`, LEAF_SNAP_ID));
  }
  snaps.push({ // add the leaf as its own drop target
    id: LEAF_SNAP_ID, // the leaf drawing
    pos: { x: leaf.x + leaf.w / 2, y: leaf.y + leaf.h / 2 }, // its centre
    radius: 0, // never a drop target: the spaces under it are
    capacity: 0, // holds nothing itself
    occupants: [], // always empty
    accepts: [], // takes no piece
    a11yLabel: "the leaf, where the hiding bananas go", // its name for a screen reader
    size: { w: leaf.w, h: leaf.h }, // drawn over the hidden spaces
  });
  return snaps; // hand back every snap
}

/**
 * Build the `addend` LOCKED pre-fill counters and wire them into the first `addend`
 * cell snaps' occupant lists. These represent the number already on the frame: they
 * are `draggable:false`, sit centered in their cell, and carry `data.locked = 1` so
 * {@link buildMakeTenScene}'s `deriveAnswer` can exclude them from the count.
 * `where` names the place they sit ("on the frame", "in the first shell", "in the basket").
 */
function buildPrefills(addend: number, cells: SnapTarget[], tier: SceneTier, where = "on the frame"): Entity[] {
  const r = markSize(COUNTER_R, tier);
  const prefills: Entity[] = [];
  for (let i = 0; i < addend; i++) {
    const cell = cells[i];
    const id = `prefill-${i}`;
    prefills.push({
      id,
      kind: "counter",
      pos: { x: cell.pos.x, y: cell.pos.y },
      shape: { type: "circle", r },
      draggable: false,
      occupies: cell.id,
      a11yLabel: `already ${where} ${i + 1}`, // "already in the first shell 2"
      tabIndexOrder: -1, // pre-fills come before the tray and are not focusable as drags
      data: { locked: 1 },
    });
    cell.occupants.push(id); // the cell is now full (capacity 1)
  }
  return prefills;
}

/**
 * Build the tray of draggable counters — exactly one per target cell (the complement
 * `10-addend` on the raft, the rest on Coconut Spill, one per hidden space on Under the
 * Leaf). Each tray counter is laid out directly BELOW its matching cell (same x, one
 * tray row beneath the board, starting at `trayTop`): this both reads as "these are
 * the counters that go in those holes" and makes the DOM-mirror keyboard path
 * unambiguous — ArrowUp from counter `i` aims straight at cell `i` (a vertical move
 * with `|dy| ≥ |dx|`, which the direction test wants), so the keyboard user can fill
 * every slot.
 */
function buildTray(emptyCells: SnapTarget[], tier: SceneTier, trayTop: number = canvasSize(1).height + TRAY_GAP): Entity[] {
  const r = markSize(COUNTER_R, tier);
  // Empty cells in both rows of the frame share x positions, so a counter for a bottom-row cell
  // sits on a second tray row instead of on top of the counter for the cell above it.
  const topRowY = Math.min(...emptyCells.map((c) => c.pos.y));
  const counters: Entity[] = [];
  for (let i = 0; i < emptyCells.length; i++) {
    const secondRow = emptyCells[i].pos.y > topRowY;
    counters.push({
      id: `counter-${i}`,
      kind: "counter",
      pos: {
        x: emptyCells[i].pos.x, // directly under its target empty cell
        y: trayTop + (secondRow ? 2 * r + 10 : 0),
      },
      shape: { type: "circle", r },
      draggable: true,
      occupies: null,
      a11yLabel: `counter ${i + 1}`,
      tabIndexOrder: i, // tray after the (non-focusable) pre-fills, stable forward order
    });
  }
  return counters;
}

/**
 * Compose the make-ten scene for an activity at a CPA level.
 *
 * Tiers: `concrete` shows the addend as locked story pieces (coconuts on the raft and
 * in the shells, bananas in the basket) and a tray of pieces to add; `pictorial` keeps
 * the same cells, the same locked pre-fills and the same drag/tap moves with every
 * counter shrunk to a dot mark (the Stage draws locked pre-fills as dashed light dots,
 * added counters as solid dots). The answer rule is identical at both tiers.
 * `abstract` is answered on the AbstractPad ("6 + ? = 10", "8 = 5 + ?"), so the
 * renderer never builds a scene for it and {@link sceneTier} rejects it here.
 */
export function buildMakeTenScene(activity: Activity, cpaLevel: CpaLevel): Scene {
  const spec = asMakeTen(activity);
  const tier = sceneTier(cpaLevel);
  const layout = makeTenLayout(spec); // which board, and where its parts are

  let snaps: SnapTarget[]; // the board's drop spaces
  let prefills: Entity[]; // the locked known part
  let counters: Entity[]; // the pieces the child moves
  if (layout.board === "raft") { // the raft board is one ten-frame
    snaps = buildCells(); // Make Ten: one ten-frame
    prefills = buildPrefills(spec.addend, snaps, tier); // the coconuts already aboard
    // The empty (non-pre-filled) cells the child fills; tray = one counter per empty.
    const emptyCells = snaps.filter((sn) => sn.occupants.length === 0);
    counters = buildTray(emptyCells, tier); // one counter per empty cell
  } else { // the shells or leaf boards
    snaps = buildPartCells(spec, layout); // two shells, or the basket and the leaf
    prefills = buildPrefills(spec.addend, snaps, tier, layout.board === "leaf" ? "in the basket" : "in the first shell"); // the known part
    // The tray: one piece under each open space (the rest of the coconuts, or a banana per hidden space).
    const open = snaps.filter((sn) => sn.capacity > 0 && sn.occupants.length === 0); // spaces a piece can go in
    counters = buildTray(open, tier, SIGN_BAND + PART_H + TRAY_GAP); // the tray just under the board
  }

  const entities = new Map<string, Entity>();
  for (const e of prefills) entities.set(e.id, e);
  for (const c of counters) entities.set(c.id, c);

  /**
   * The answer = number of cells occupied by a CHILD-added counter — i.e. occupied
   * cells whose occupant is NOT a locked pre-fill (`data.locked`). This excludes the
   * `addend` pre-fills, so the value is the count the child contributed and equals
   * the missing part (`whole - addend`) exactly when correct (the check `gradeAnswer` makes).
   */
  const deriveAnswer = (s: Scene): Answer => {
    let value = 0;
    for (const snap of s.snaps) {
      for (const occId of snap.occupants) {
        const occ = s.entities.get(occId);
        if (occ !== undefined && occ.data?.locked !== 1) value += 1;
      }
    }
    return { kind: "count", value };
  };

  return createScene({ entities, snaps, allowPan: false, deriveAnswer });
}
