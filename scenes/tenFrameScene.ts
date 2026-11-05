/**
 * Scene builder for the ten-frame manipulative — the data the new `interaction/`
 * runtime plays. This is the REFERENCE port: it turns a `ten_frame_build`
 * {@link Activity} into a pure {@link Scene} (cells = magnetic snap targets, a tray
 * of draggable counter entities, and a `deriveAnswer` that reports the count). The
 * adapter component ({@link import("../manipulatives/TenFrame").default}) feeds this
 * to {@link import("../interaction/useInteraction").useInteraction}; the kernel owns
 * all gesture/keyboard behavior, so this file is just geometry + the answer rule.
 *
 * Direct-manipulation model (replaces the old tap-to-fill toggle): the child DRAGS
 * a counter from the tray into a ten-frame cell. Each cell is a capacity-1 snap that
 * `accepts: ["counter"]`; dropping inside a cell's magnetic radius snaps the counter
 * to the cell center and marks the cell occupied. The committed answer is the number
 * of cells currently holding a counter — identical to what the old renderer produced,
 * so `gradeAnswer` (value === activity.target) is unchanged.
 *
 * Geometry is consumed from `manipulatives/layout.ts` (the shared ten-frame grid) so
 * the snap centers line up exactly with where the cells are drawn — the DOM mirror
 * and the Pixi canvas both read these same scene positions.
 *
 * Pattern note for the other 6 ports: (1) narrow the activity union with a guard that
 * throws on the wrong type; (2) build SnapTargets from the renderer's `*Layout.ts`;
 * (3) build the draggable entities; (4) return a `createScene({...})` whose
 * `deriveAnswer` maps scene occupancy → the {@link Answer} that `gradeAnswer` expects.
 */

import type { Activity, CpaLevel } from "../core/types";
import type { Answer } from "../player/kernel";
import { type Scene, type Entity, type SnapTarget, createScene } from "../interaction/scene";
import { CELL, CELLS_PER_FRAME, cellLayout, canvasSize } from "../manipulatives/layout";
import { markSize, sceneTier, type SceneTier } from "./tier";

/** Counter radius — fits comfortably inside a {@link CELL}px cell with margin. */
const COUNTER_R = Math.round(CELL * 0.4); // ~22px for the default 56px cell

/**
 * Magnetic capture radius for a cell. Generous (≈¾ of a cell) so a child's
 * imprecise drop still clicks into place — the "magnetic snap" the spec calls for —
 * while staying small enough that the *nearest* cell wins on a release between two.
 */
const CELL_SNAP_R = Math.round(CELL * 0.75); // ~42px

/** Gap between the bottom of the frame and the tray row of counters. */
const TRAY_GAP = 28;
/** Horizontal pitch of counters laid out in the tray. */
const TRAY_PITCH = COUNTER_R * 2 + 12;

/** Narrow the activity union to the ten-frame variant (mirrors `asTenFrame`). */
function asTenFrameBuild(activity: Activity): Extract<Activity, { type: "ten_frame_build" }> {
  if (activity.type !== "ten_frame_build") {
    throw new Error(`buildTenFrameScene received a ${activity.type} activity`);
  }
  return activity;
}

/**
 * Build the `frames*10` cell snap targets from the shared layout. Each cell's
 * `pos` is the cell CENTER (layout returns the top-left, so we add half a cell),
 * keeping the snap aligned with the drawn cell. Capacity 1 = one counter per cell.
 */
function buildCells(frames: 1 | 2): SnapTarget[] {
  const total = frames * CELLS_PER_FRAME;
  const cells: SnapTarget[] = [];
  for (let i = 0; i < total; i++) {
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
 * Barrel of Monkeys (`layout: "chain"`): the ten-frame stood on its side. Two chains of five links
 * hang from a branch, so a placed monkey hooks under the one above it and the 5-and-5 structure of
 * the ten-frame is kept (left chain first, top to bottom). The supply waits to the right.
 */
export const CHAIN = {
  /** Distance between the two chains' centres. */
  colGap: 96,
  /** Height of one link (a monkey hooks onto the one above). */
  link: 52,
  /** Where the first link hangs below the branch. */
  top: 46,
  /** Left edge of the first chain's slots. */
  left: 24,
} as const;

export function chainCellCenter(index: number): { x: number; y: number } {
  const col = Math.floor(index / 5);
  const row = index % 5;
  return { x: CHAIN.left + CELL / 2 + col * CHAIN.colGap, y: CHAIN.top + CELL / 2 + row * CHAIN.link };
}

/** The chains' drawn width and height (the branch spans it). */
export function chainSize(): { width: number; height: number } {
  return { width: CHAIN.left * 2 + CELL + CHAIN.colGap, height: CHAIN.top + 5 * CHAIN.link + 16 };
}

function buildChainCells(): SnapTarget[] {
  return Array.from({ length: CELLS_PER_FRAME }, (_, i) => ({
    id: `cell-${i}`,
    pos: chainCellCenter(i),
    radius: CELL_SNAP_R,
    capacity: 1,
    occupants: [],
    accepts: ["counter"],
    a11yLabel: `link ${i + 1}`,
    size: { w: CELL, h: CELL },
  }));
}

/** The monkeys waiting beside the chains, in rows of five. */
function buildChainTray(tier: SceneTier): Entity[] {
  const { width } = chainSize();
  const r = markSize(COUNTER_R, tier);
  return Array.from({ length: CELLS_PER_FRAME }, (_, i) => ({
    id: `counter-${i}`,
    kind: "counter",
    pos: { x: width + 30 + COUNTER_R + (i % 5) * TRAY_PITCH, y: CHAIN.top + CELL / 2 + Math.floor(i / 5) * (COUNTER_R * 2 + 18) },
    shape: { type: "circle" as const, r },
    draggable: true,
    occupies: null,
    a11yLabel: `counter ${i + 1}`,
    tabIndexOrder: i,
  }));
}

/**
 * Build the tray of draggable counters below the frame. We supply one counter per
 * cell (`frames*10`) so the child always has enough to reach any target without
 * running out, and a never-placed counter's drag-miss reverts to its tray "home"
 * (the kernel records `_homeX/_homeY` on {@link import("../interaction/scene").beginDrag}).
 * Counters are laid out in rows the same width as the frame.
 */
function buildTray(frames: 1 | 2, supply: number, tier: SceneTier): Entity[] {
  const { width, height } = canvasSize(frames);
  const perRow = Math.max(1, Math.floor((width - COUNTER_R) / TRAY_PITCH));
  const trayTop = height + TRAY_GAP;
  const r = markSize(COUNTER_R, tier);
  const counters: Entity[] = [];
  for (let i = 0; i < supply; i++) {
    const row = Math.floor(i / perRow);
    const col = i % perRow;
    counters.push({
      id: `counter-${i}`,
      kind: "counter",
      pos: {
        x: COUNTER_R + col * TRAY_PITCH,
        y: trayTop + row * (COUNTER_R * 2 + 12),
      },
      shape: { type: "circle", r },
      draggable: true,
      occupies: null,
      a11yLabel: `counter ${i + 1}`,
      // tabIndexOrder keeps the tray in a stable forward Tab order after the cells.
      tabIndexOrder: i,
    });
  }
  return counters;
}

/**
 * Firefly Count (`layout: "scatter"`): where the fireflies start, scattered over the meadow under the
 * jar instead of lined up in a tray. Twelve spots on three staggered rows of a jittered grid; the
 * spots are used in a stride-5 order so a small set is spread over the whole meadow, not bunched in
 * one corner. Neighbouring spots stay at least 56 scene px apart, so every firefly keeps its own press.
 */
export const SCATTER = {
  /** Spots across one row. */
  cols: 4,
  /** Rows of spots. */
  rows: 3,
  /** Horizontal distance between spots in a row. */
  pitchX: 84,
  /** Vertical distance between rows. */
  pitchY: 70,
  /** Gap between the bottom of the jar and the first row's centres. */
  top: 50,
} as const; // freeze the jar-meadow layout numbers as read-only literals

/**
 * The centre of the `index`-th firefly's starting spot (0-based, at most 11). Input: the firefly's
 * index. Returns its scene position. Pure geometry: a staggered grid (odd rows shifted half a pitch)
 * nudged by a small fixed jitter worked out from the spot's number, so the set looks scattered while
 * staying evenly spaced.
 */
export function scatterSpot(index: number): { x: number; y: number } {
  const spots = SCATTER.cols * SCATTER.rows; // twelve spots in all
  const spot = (index * 5) % spots; // stride 5 visits every spot once (5 and 12 share no factor)
  const row = Math.floor(spot / SCATTER.cols); // which row the spot is on
  const col = spot % SCATTER.cols; // which column of that row
  const shift = row % 2 === 1 ? SCATTER.pitchX / 2 : 0; // odd rows sit half a pitch to the right
  const jitterX = (((spot * 7) % 5) - 2) * 4; // a fixed nudge of -8 to 8 px across
  const jitterY = (((spot * 3) % 5) - 2) * 4; // and -8 to 8 px down
  const { height } = canvasSize(1); // the jar is one frame tall
  return { // the firefly's spot as a scene point
    x: SCATTER.pitchX / 2 + col * SCATTER.pitchX + shift + jitterX, // across the meadow
    y: height + SCATTER.top + row * SCATTER.pitchY + jitterY, // below the jar
  };
}

/**
 * Hop Off the Log (`variant: "separate"`): the pond under Zen's log where a frog lands when it
 * hops off. One lily-pad spot per frog, five to a row, so a frog always has its own spot to go to.
 */
export const POND = {
  /** Spots across one row of the pond. */
  perRow: 5,
  /** Horizontal distance between spots. */
  pitchX: 64,
  /** Vertical distance between the two rows. */
  pitchY: 60,
  /** Gap between the bottom of the log and the first row's centres. */
  top: 58,
} as const; // freeze the pond layout numbers as read-only literals

/**
 * The centre of the `index`-th frog's spot in the pond (0-based, at most 9). Input: the frog's index.
 * Returns its scene position. Pure geometry: two rows of five pads centred under the log, the second
 * row nudged a quarter pitch so the pads look floated rather than ruled.
 */
export function pondSpot(index: number): { x: number; y: number } {
  const { width, height } = canvasSize(1); // the log is one frame
  const row = Math.floor(index / POND.perRow); // first or second row of lily pads
  const col = index % POND.perRow; // which pad along the row
  const rowWidth = (POND.perRow - 1) * POND.pitchX; // centre to centre across a full row
  const nudge = row % 2 === 1 ? POND.pitchX / 4 : 0; // the second row is shifted a quarter pitch
  return { // the pad's centre as a scene point
    x: (width - rowWidth) / 2 + col * POND.pitchX + nudge, // centred under the log
    y: height + POND.top + row * POND.pitchY, // below the log
  };
}

/** The pond's drawn outline (scene px): every lily-pad spot plus a margin of water around it. */
export function pondBounds(): { x: number; y: number; w: number; h: number } {
  const margin = 44; // room around the outer pads for the water's edge
  const spots = Array.from({ length: CELLS_PER_FRAME }, (_, i) => pondSpot(i)); // all ten pads
  const left = Math.min(...spots.map((p) => p.x)) - margin; // the leftmost pad, plus water
  const right = Math.max(...spots.map((p) => p.x)) + margin; // the rightmost pad, plus water
  const top = Math.min(...spots.map((p) => p.y)) - margin; // the top row, plus water
  const bottom = Math.max(...spots.map((p) => p.y)) + margin; // the bottom row, plus water
  return { x: left, y: top, w: right - left, h: bottom - top }; // the rectangle of water that covers every pad: left, top, width, height
}

/**
 * The scattered fireflies: exactly `target` of them (the set the child counts), each starting at,
 * and returning to, its own meadow spot. Input: how many, and the tier (a dot is drawn smaller).
 * Returns the new entities; changes nothing else.
 */
function buildScatter(target: number, tier: SceneTier): Entity[] {
  const r = markSize(COUNTER_R, tier); // a firefly, or a dot at the pictorial tier
  return Array.from({ length: target }, (_, i) => ({ // one firefly per counted piece, laid out on its own spot
    id: `counter-${i}`, // same ids as the tray, so the keyboard helpers and tests treat them alike
    kind: "counter" as const, // a counter: it fits a ten-frame cell
    pos: scatterSpot(i), // its spot in the meadow
    shape: { type: "circle" as const, r }, // round hit shape
    draggable: true, // the child moves it
    occupies: null, // not in the jar yet
    a11yLabel: `counter ${i + 1}`, // named "firefly 3" by the Stage
    tabIndexOrder: i, // stable forward Tab order
  }));
}

/**
 * Put the first `count` pieces of a supply on the frame before the child starts (One More Banana,
 * Hop Off the Log). Each piece moves into cell `i`, and its ORIGIN is set to where it waits off the
 * frame (its tray spot, or its pond spot), so a tap or a missed drop sends it there and it stops being
 * counted. Inputs: the pieces, the cells, how many to place, and each piece's off-frame home.
 * Returns nothing; mutates the pieces and the cells' occupant lists.
 */
function preplace(pieces: Entity[], cells: SnapTarget[], count: number, homeOf: (i: number) => { x: number; y: number }): void {
  for (let i = 0; i < count; i++) { // walk the first `count` pieces, one per cell
    const piece = pieces[i]; // the i-th piece of the supply
    const cell = cells[i]; // the i-th cell, in reading order
    const home = homeOf(i); // where it goes when it leaves the frame
    piece.data = { ...(piece.data ?? {}), _originX: home.x, _originY: home.y }; // its way off the frame
    piece.pos = { x: cell.pos.x, y: cell.pos.y }; // drawn in the cell
    piece.occupies = cell.id; // and counted there
    cell.occupants.push(piece.id); // the cell is now full (capacity 1)
  }
}

/**
 * Hop On the Log (`startLocked`): the `count` frogs already on the log, locked in cells 0 to
 * count-1 (they never move, and the Stage draws them as fixed pieces). They are counted with the
 * rest, so the answer is the whole log. Inputs: how many, the cells, the tier. Returns the locked
 * entities; mutates the cells' occupant lists.
 */
function buildLockedStart(count: number, cells: SnapTarget[], tier: SceneTier): Entity[] {
  const r = markSize(COUNTER_R, tier); // a frog, or a dot at the pictorial tier
  const locked: Entity[] = []; // the pieces that stay
  for (let i = 0; i < count; i++) { // one locked piece for each cell the start fills, in reading order
    const cell = cells[i]; // the i-th cell in reading order
    const id = `prefill-${i}`; // apart from the child's pieces
    locked.push({ // add the locked piece to the list of pieces that stay
      id, // its id
      kind: "counter", // it sits in a cell like any counter
      pos: { x: cell.pos.x, y: cell.pos.y }, // centred in its cell
      shape: { type: "circle", r }, // the same size as the child's pieces
      draggable: false, // it stays put
      occupies: cell.id, // counted in its cell
      a11yLabel: `already on the frame ${i + 1}`, // what it is, if ever named
      tabIndexOrder: -1, // not a Tab stop
      data: { locked: 1 }, // the Stage draws it as a locked piece
    });
    cell.occupants.push(id); // the cell is full
  }
  return locked; // hand back the pieces that stay on the frame
}

/**
 * True for the ten-frame items whose move is taking pieces OFF the frame (Hop Off the Log, one less
 * banana). Input: any activity. Returns false for every other board.
 */
export function removesPieces(activity: Activity): boolean {
  if (activity.type !== "ten_frame_build") return false; // only ten-frame items start with pieces to take off
  return activity.variant === "separate" || (activity.start !== undefined && activity.target < activity.start); // fewer at the end than at the start
}

/**
 * Where a piece that leaves the frame goes, in words for the live region ("frog 3 in the pond").
 * Input: any activity. Returns the pond for Hop Off the Log, the meadow for Firefly Count, the bank
 * for Hop On the Log, and the tray for every other board.
 */
export function homePhrase(activity: Activity): string {
  if (activity.type !== "ten_frame_build") return "back in the tray"; // every other board has a tray
  if (activity.variant === "separate") return "in the pond"; // hopped off the log
  if (activity.layout === "scatter") return "back in the meadow"; // flew back to its spot
  if (activity.variant === "join") return "back on the bank"; // still waiting to hop on
  return "back in the tray"; // the basket's tray
}

/**
 * The scene-space area a board's drawing needs beyond its pieces and cells. Input: any activity.
 * Returns the pond under the log for Hop Off the Log (its frogs start on the log, so the pieces alone
 * would not reach the water), and null for every board the pieces already cover.
 */
export function frameExtraBounds(activity: Activity): { x: number; y: number; w: number; h: number } | null {
  if (activity.type !== "ten_frame_build" || activity.variant !== "separate") return null; // only the pond lies off the pieces
  return pondBounds(); // the water and every lily pad
}

/**
 * Compose the ten-frame scene for an activity at a CPA level.
 *
 * Tiers: `concrete` lays out banana-sized counters (nuts for teen numbers); `pictorial` lays out the same
 * cells, the same tray and the same drag/tap moves with counters shrunk to dot
 * marks (the Stage draws them as plain dots). The answer rule is identical at both
 * tiers. `abstract` is answered on the AbstractPad (the sentence "5 + 2 = ?"), so
 * the renderer never builds a scene for it and {@link sceneTier} rejects it here.
 *
 * The opening board follows the item's fields:
 *   `layout: "scatter"`     exactly `target` pieces scattered over the meadow, no tray (Firefly Count);
 *   `start` + `startLocked` that many locked pieces on the frame and a tray of the rest (Hop On the Log);
 *   `start`, not locked     that many pieces on the frame that the child may take off: back to their
 *                           tray spots (One More Banana), or into the pond with no tray (Hop Off the Log).
 * Whatever the board, the answer is the count on the frame when Done is pressed.
 */
export function buildTenFrameScene(activity: Activity, cpaLevel: CpaLevel): Scene {
  const spec = asTenFrameBuild(activity);
  const tier = sceneTier(cpaLevel);

  const chain = spec.layout === "chain" && spec.frames === 1;
  const scatter = spec.layout === "scatter" && spec.frames === 1; // Firefly Count: one jar, scattered pieces
  const snaps = chain ? buildChainCells() : buildCells(spec.frames);
  const start = Math.min(spec.start ?? 0, spec.frames * CELLS_PER_FRAME); // pieces on the frame at the start, never more than it holds
  const locked = spec.startLocked === true ? buildLockedStart(start, snaps, tier) : []; // Hop On the Log's frogs that stay
  let counters: Entity[]; // the pieces the child moves
  if (chain) { // chain layout (Barrel of Monkeys): monkeys beside the branch
    counters = buildChainTray(tier); // monkeys beside the branch
  } else if (scatter) { // scattered layout (Firefly Count): fireflies around the jar
    counters = buildScatter(spec.target, tier); // the fireflies to count, and no more
  } else if (spec.variant === "separate") { // Hop Off the Log: the frogs start on the log
    counters = buildTray(spec.frames, start, tier); // only the frogs on the log: none wait on the bank
    // They start on the log and hop off into the pond: the last frog on the log has the first pad
    // (top row, left), so the frogs a child takes off first land where they are easiest to see.
    preplace(counters, snaps, start, (i) => pondSpot(start - 1 - i));
  } else { // any other ten-frame kind: a tray of pieces beside the frame
    // One counter per empty cell so the supply never limits the child (one per cell when nothing is locked).
    counters = buildTray(spec.frames, spec.frames * CELLS_PER_FRAME - locked.length, tier);
    // One More Banana: the bananas already in the basket can come out, back to their own tray spots.
    if (locked.length === 0 && start > 0) preplace(counters, snaps, start, (i) => ({ ...counters[i].pos }));
  }

  const entities = new Map<string, Entity>();
  for (const e of locked) entities.set(e.id, e); // the fixed frogs first
  for (const c of counters) entities.set(c.id, c); // then every piece the child moves

  /**
   * The answer = number of cells currently occupied by a counter. We count via the
   * snap occupants (capacity-1 cells), which is exactly the placed-counter count
   * (locked pieces included: Hop On the Log asks how many are on the log now),
   * and matches `gradeAnswer`'s `value === activity.target` check for ten_frame_build.
   */
  const deriveAnswer = (s: Scene): Answer => {
    let value = 0;
    for (const snap of s.snaps) {
      if (snap.occupants.length > 0) value += 1;
    }
    return { kind: "count", value };
  };

  return createScene({ entities, snaps, allowPan: false, deriveAnswer });
}
