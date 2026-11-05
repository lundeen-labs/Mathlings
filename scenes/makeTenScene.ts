/**
 * Scene builder for the make-ten manipulative — a direct-manipulation port onto
 * the new `interaction/` runtime, copied structurally from {@link buildTenFrameScene}.
 * Make-ten IS a single 2×5 ten-frame: a fixed addend already on the frame, and the
 * child drags the *complement* of NEW counters into the empty cells until ten is made.
 *
 * Pre-fill model (the one thing that differs from the ten-frame port): the first
 * `addend` cells start PRE-FILLED with LOCKED counters — `draggable:false` counter
 * entities that already occupy those capacity-1 cell snaps. Because those cells are
 * full and the child's tray counters can't be dropped there (snap is at capacity),
 * the child can only fill the remaining `10-addend` empty cells. The tray holds
 * exactly `10-addend` draggable counters — the complement — so a full tray placed
 * is the correct answer.
 *
 * deriveAnswer counts ONLY the counters the CHILD added, never the locked pre-fills:
 * a locked pre-fill carries `data.locked = 1`, so we count occupied cells whose
 * occupant is a non-locked entity. Equivalently this is (occupied cells − addend),
 * but counting non-locked occupants is robust to which cells got filled. The result
 * equals `10-addend` exactly when correct — matching `gradeAnswer`'s make_ten check
 * (`value === answerKey(activity)`, the missing part of the whole).
 *
 * Geometry reuses `manipulatives/layout.ts` (the shared single-frame ten-frame grid),
 * identical to the ten-frame port, so the DOM mirror and Pixi canvas line up.
 *
 * The two number-bond kinds build boards of their own (contract `docs/curriculum/delivery/wave-0-1a.md` P4):
 *
 * - **Under the Leaf** (`hidden`): the `addend` bananas in sight sit on the left in rows of five (fixed
 *   pieces, not in any slot), and a leaf lies on the right: one drop zone ({@link LEAF_ID}) that takes up
 *   to the whole. The basket under the leaf holds two more bananas than the whole ({@link leafSupply}, so
 *   it never shows the whole), and the child can put on the leaf any count from none to the whole: the
 *   right count, the whole (a part taken for the whole), the part in sight again, or too many. The
 *   answer is the count on the leaf.
 * - **Coconut Spill** (`spill`): two shells ({@link SHELL_LEFT}, {@link SHELL_RIGHT}), each able to hold the
 *   whole, start with the shown split (`addend` left, the rest right). The coconuts are removable pre-fills
 *   ({@link placePrefill}) whose tray is the sand under the right shell (rows of five, clear of the guide's
 *   corner, {@link sandPosition}), so a tap sends one to the sand and a second tap
 *   drops it in the first shell with room. The answer is the partition `[left, right]`. The shell the
 *   worked split ({@link anotherWay}) grows is listed first, so a coconut tapped twice out of the other
 *   shell, the one the narrowed hint rings, lands in it: one coconut moved by taps alone is the new way
 *   the worked hint shows, for every whole of 4 or more.
 *
 * Both zones are drawn by the board's decor (`game/decor/makeTen.tsx`: a leaf, two half shells), not by
 * the Stage's slot art, so each is `drawnAs` itself: the Stage draws no slot art for it, while its
 * accessible region, label and hint ring stay.
 */

import type { Activity, ActivityOf, CpaLevel } from "../core/types";
import { anotherWay, numberKey, type Answer } from "../player/kernel";
import { type Scene, type Entity, type SnapTarget, createScene, moveEntityToSnap } from "../interaction/scene";
import { CELL, CELLS_PER_FRAME, GAP, PAD, cellLayout, canvasSize } from "../manipulatives/layout";
import { markSize, sceneTier, type SceneTier } from "./tier";
import { lockedPrefill, placePrefill } from "./prefill";

/** Counter radius — fits comfortably inside a {@link CELL}px cell with margin. */
const COUNTER_R = Math.round(CELL * 0.4); // ~22px for the default 56px cell

/** Magnetic capture radius for a cell (≈¾ of a cell) — same as the ten-frame port. */
const CELL_SNAP_R = Math.round(CELL * 0.75); // ~42px

/** Gap between the bottom of the frame and the tray row of counters. */
const TRAY_GAP = 28;

/** Narrow the activity union to the make_ten variant. */
function asMakeTen(activity: Activity): Extract<Activity, { type: "make_ten" }> {
  if (activity.type !== "make_ten") {
    throw new Error(`buildMakeTenScene received a ${activity.type} activity`);
  }
  return activity;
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
 * Build the `addend` LOCKED pre-fill counters and wire them into the first `addend`
 * cell snaps' occupant lists ({@link lockedPrefill}). These represent the number already
 * on the frame: they are `draggable:false`, sit centered in their cell, and carry
 * `data.locked = 1` so {@link buildMakeTenScene}'s `deriveAnswer` can exclude them from the count.
 */
function buildPrefills(addend: number, cells: SnapTarget[], tier: SceneTier): Entity[] {
  const r = markSize(COUNTER_R, tier);
  return lockedPrefill(cells, addend, (i) => ({
    id: `prefill-${i}`,
    kind: "counter",
    shape: { type: "circle", r },
    a11yLabel: `already on the frame ${i + 1}`,
  }));
}

/**
 * Build the tray of draggable counters — exactly one per EMPTY cell (the complement
 * `10-addend`) so a full tray placed makes ten. Each tray counter is laid out
 * directly BELOW its matching empty cell (same x, one tray row beneath the frame):
 * this both reads as "these are the counters that go in those holes" and makes the
 * DOM-mirror keyboard path unambiguous — ArrowUp from counter `i` aims straight at
 * empty cell `i` (a vertical move with `|dy| ≥ |dx|`, which the direction test wants),
 * so the keyboard user can fill every slot. (The ten-frame port leaned on surplus
 * supply for this; aligning the tray to the empty cells is the cleaner guarantee.)
 */
function buildTray(emptyCells: SnapTarget[], tier: SceneTier): Entity[] {
  const { height } = canvasSize(1);
  const r = markSize(COUNTER_R, tier);
  const trayTop = height + TRAY_GAP;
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

// ---- Under the Leaf and Coconut Spill geometry (scene px), shared with the decor ---------------

/** The leaf's drop zone on an Under the Leaf board. */
export const LEAF_ID = "leaf";
/** The two shells of a Coconut Spill board. */
export const SHELL_LEFT = "shell-left";
export const SHELL_RIGHT = "shell-right";

/** Pitch of the pieces in sight, in rows of five: the ten-frame's own cell pitch. */
const SEEN_PITCH = CELL + GAP;
/** The pieces in sight sit five to a row, as on a ten-frame. */
const SEEN_COLS = 5;
/** Pitch of the tray (and the sand) under a zone. */
const TRAY_PITCH = 52;
/** A zone takes five pieces a row, two rows: room for a whole of ten. */
export const ZONE = { w: 260, h: 120 } as const;
/** A zone's magnet reaches its whole width, but not the tray that sits {@link ZONE_TO_TRAY} below it. */
const ZONE_SNAP_R = 120;
/** From a zone's centre down to the first row of its tray (or the sand). */
const ZONE_TO_TRAY = 150;
/** Pieces per tray row. */
const TRAY_PER_ROW = 5;

/** Where the leaf lies: right of two rows of five bananas (with room for the leaf's tip), level with their middle. */
export const LEAF_CENTER = { x: PAD + SEEN_COLS * SEEN_PITCH + 70 + ZONE.w / 2, y: PAD + SEEN_PITCH } as const;
/** Where each shell sits on a spill board (their centres are {@link ZONE}.w + 50 apart). */
export const SHELL_CENTERS = {
  [SHELL_LEFT]: { x: PAD + ZONE.w / 2 + 10, y: PAD + 60 },
  [SHELL_RIGHT]: { x: PAD + ZONE.w * 1.5 + 60, y: PAD + 60 },
} as const;

/** Centre of the `i`-th banana in sight: rows of five, laid out as a ten-frame lays out its counters. */
export function seenPosition(i: number): { x: number; y: number } {
  return {
    x: PAD + (i % SEEN_COLS) * SEEN_PITCH + CELL / 2,
    y: PAD + Math.floor(i / SEEN_COLS) * SEEN_PITCH + CELL / 2,
  };
}

/** Centre of the `i`-th of `n` tray spots, in rows of five centred under `x`, starting {@link ZONE_TO_TRAY} below `y`. */
function trayPosition(i: number, n: number, x: number, y: number): { x: number; y: number } {
  const perRow = Math.min(TRAY_PER_ROW, n);
  const col = i % perRow;
  const row = Math.floor(i / perRow);
  return { x: x - ((perRow - 1) * TRAY_PITCH) / 2 + col * TRAY_PITCH, y: y + ZONE_TO_TRAY + row * TRAY_PITCH };
}

/** Most bananas Under the Leaf's basket holds (two rows of five and two more). */
const LEAF_SUPPLY_MAX = 12;

/**
 * How many bananas Under the Leaf's basket holds: two more than the whole (at most
 * {@link LEAF_SUPPLY_MAX}), so its count never equals the whole and the basket never reads as "the 8
 * in all". The leaf still takes no more than the whole, so every miss the kind names stays reachable.
 */
export function leafSupply(whole: number): number {
  return Math.min(whole + 2, LEAF_SUPPLY_MAX);
}

/**
 * The box round the centres of Under the Leaf's `supply` tray spots (the bananas to put on the leaf),
 * where the decor draws the basket they come from: that store is drawn apart from the bananas in sight,
 * so the board never seems to show more bananas "in all" than the whole.
 */
export function leafTrayBox(supply: number): { x0: number; x1: number; y0: number; y1: number } {
  const first = trayPosition(0, supply, LEAF_CENTER.x, LEAF_CENTER.y);
  const last = trayPosition(supply - 1, supply, LEAF_CENTER.x, LEAF_CENTER.y);
  const lastOfFirstRow = trayPosition(Math.min(TRAY_PER_ROW, supply) - 1, supply, LEAF_CENTER.x, LEAF_CENTER.y);
  return { x0: first.x, x1: lastOfFirstRow.x, y0: first.y, y1: last.y };
}

/**
 * The middle of the sand's rows: under the right shell, a little right of its centre. The guide's corner
 * (its bubble, the hint and correction panels) opens over the board's lower left, and a coconut left on
 * the sand is exactly what the "put every one in a group" correction asks the child to move, so the sand
 * sits on the board's right, clear of that corner at tablet sizes (1024 px wide and up).
 */
const SAND_X = SHELL_CENTERS[SHELL_RIGHT].x + 12;

/** Centre of the `i`-th of `n` coconuts on the sand: rows of five under the right shell. */
export function sandPosition(i: number, n: number): { x: number; y: number } {
  return trayPosition(i, n, SAND_X, SHELL_CENTERS[SHELL_RIGHT].y);
}

/** The box round the centres of the `n` sand spots, where the decor draws the sand. */
export function sandBox(n: number): { x0: number; x1: number; y0: number; y1: number } {
  const first = sandPosition(0, n);
  const lastOfFirstRow = sandPosition(Math.min(TRAY_PER_ROW, n) - 1, n);
  const last = sandPosition(n - 1, n);
  return { x0: first.x, x1: lastOfFirstRow.x, y0: first.y, y1: last.y };
}

/** A drop zone the board's decor draws ({@link ZONE}-sized, `drawnAs` itself). */
function zone(id: string, pos: { x: number; y: number }, capacity: number, a11yLabel: string): SnapTarget {
  return {
    id,
    pos: { x: pos.x, y: pos.y },
    size: { w: ZONE.w, h: ZONE.h },
    radius: ZONE_SNAP_R,
    capacity,
    occupants: [],
    accepts: ["counter"],
    a11yLabel,
    drawnAs: id,
  };
}

/** A draggable counter at `pos` (its tray origin, recorded by `createScene`). */
function freeCounter(id: string, pos: { x: number; y: number }, r: number, order: number): Entity {
  return { id, kind: "counter", pos, shape: { type: "circle", r }, draggable: true, occupies: null, a11yLabel: `counter ${order + 1}`, tabIndexOrder: order };
}

/** Count the pieces in a snap that the child can move (a locked pre-fill is never counted). */
function placedIn(s: Scene, snapId: string): number {
  const snap = s.snaps.find((sn) => sn.id === snapId);
  if (snap === undefined) return 0;
  return snap.occupants.filter((id) => s.entities.get(id)?.data?.locked !== 1).length;
}

/**
 * Under the Leaf: the bananas in sight (fixed, not in a slot), the leaf (up to the whole), and a basket of
 * {@link leafSupply} bananas under the leaf. The answer is the count on the leaf.
 */
function buildHiddenScene(activity: ActivityOf<"make_ten">, tier: SceneTier): Scene {
  const whole = activity.whole ?? 10;
  const r = markSize(COUNTER_R, tier);
  const leaf = zone(LEAF_ID, LEAF_CENTER, whole, "the leaf");
  const entities = new Map<string, Entity>();
  for (let i = 0; i < activity.addend; i++) {
    // In sight, given, and not part of the answer: a fixed piece in no slot (never picked, never counted).
    entities.set(`seen-${i}`, {
      id: `seen-${i}`,
      kind: "counter",
      pos: seenPosition(i),
      shape: { type: "circle", r },
      draggable: false,
      occupies: null,
      a11yLabel: `counter you can see ${i + 1}`,
      tabIndexOrder: -1,
    });
  }
  const supply = leafSupply(whole);
  for (let i = 0; i < supply; i++) {
    entities.set(`counter-${i}`, freeCounter(`counter-${i}`, trayPosition(i, supply, LEAF_CENTER.x, LEAF_CENTER.y), r, i));
  }
  const deriveAnswer = (s: Scene): Answer => ({ kind: "count", value: placedIn(s, LEAF_ID) });
  return createScene({ entities, snaps: [leaf], allowPan: false, deriveAnswer });
}

/**
 * Coconut Spill: two shells holding the shown split, the coconuts removable to the sand below. The
 * answer is `[left shell, right shell]`; coconuts left on the sand are in neither part.
 */
function buildSpillScene(activity: ActivityOf<"make_ten">, tier: SceneTier): Scene {
  const whole = activity.whole ?? 10;
  const r = markSize(COUNTER_R, tier);
  const word = tier === "pictorial" ? "group" : "shell";
  const left = zone(SHELL_LEFT, SHELL_CENTERS[SHELL_LEFT], whole, `left ${word}`);
  const right = zone(SHELL_RIGHT, SHELL_CENTERS[SHELL_RIGHT], whole, `right ${word}`);
  // A tapped coconut lands in the first shell with room (`firstOpenSnap`), and both shells always have
  // room, so list first the shell the worked split grows: a coconut tapped out of the other one (the
  // shell the narrowed hint rings) lands where the worked hint shows it going.
  const grows = anotherWay(activity)[0] > activity.addend ? SHELL_LEFT : SHELL_RIGHT;
  const snaps = grows === SHELL_LEFT ? [left, right] : [right, left];
  const entities = new Map<string, Entity>();
  for (let i = 0; i < whole; i++) entities.set(`counter-${i}`, freeCounter(`counter-${i}`, sandPosition(i, whole), r, i));
  const deriveAnswer = (s: Scene): Answer => ({ kind: "partition", parts: [placedIn(s, SHELL_LEFT), placedIn(s, SHELL_RIGHT)] });
  const scene = createScene({ entities, snaps, allowPan: false, deriveAnswer, homeLabel: tier === "pictorial" ? "below the groups" : "on the sand" });
  // After createScene, so each coconut keeps its spot on the sand as the place a tap sends it back to.
  placePrefill(
    scene,
    Array.from({ length: whole }, (_, i) => ({ entityId: `counter-${i}`, snapId: i < activity.addend ? SHELL_LEFT : SHELL_RIGHT })),
  );
  return scene;
}

/**
 * Compose the make-ten scene for an activity at a CPA level.
 *
 * Tiers: `concrete` shows the addend as locked coconuts on the raft and a tray of coconuts to
 * add; `pictorial` keeps the same cells, the same locked pre-fills and the same
 * drag/tap moves with every counter shrunk to a dot mark (the Stage draws locked
 * pre-fills as dashed light dots, added counters as solid dots). The answer rule is
 * identical at both tiers. `abstract` is answered on the AbstractPad ("6 + ? = 10"),
 * so the renderer never builds a scene for it and {@link sceneTier} rejects it here.
 * Under the Leaf and Coconut Spill keep the same rule: the same board at both tiers, its pieces drawn
 * as dots at the pictorial one.
 */
export function buildMakeTenScene(activity: Activity, cpaLevel: CpaLevel): Scene {
  const spec = asMakeTen(activity);
  const tier = sceneTier(cpaLevel);
  if (spec.variant === "hidden") return buildHiddenScene(spec, tier);
  if (spec.variant === "spill") return buildSpillScene(spec, tier);

  const snaps = buildCells();
  const prefills = buildPrefills(spec.addend, snaps, tier);
  // The empty (non-pre-filled) cells the child fills; tray = one counter per empty.
  const emptyCells = snaps.filter((sn) => sn.occupants.length === 0);
  const counters = buildTray(emptyCells, tier);

  const entities = new Map<string, Entity>();
  for (const e of prefills) entities.set(e.id, e);
  for (const c of counters) entities.set(c.id, c);

  /**
   * The answer = number of cells occupied by a CHILD-added counter — i.e. occupied
   * cells whose occupant is NOT a locked pre-fill (`data.locked`). This excludes the
   * `addend` pre-fills, so the value is the count the child contributed and equals
   * `10-addend` exactly when correct (the make_ten complement `gradeAnswer` checks).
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

/**
 * Play the board to `value` the way a child would. Make Ten: the first `value` tray counters into the
 * empty cells after the locked addend (cells `addend`, `addend + 1`, ...). Under the Leaf: `value` tray
 * bananas onto the leaf. Coconut Spill: coconuts moved between the shells until the left one holds
 * `value` and the right the rest. Used by the CPA round-trip test.
 */
export function solveTo(scene: Scene, activity: ActivityOf<"make_ten">, value: number): void {
  const free = [...scene.entities.values()].filter((e) => e.draggable && e.kind === "counter");
  if (activity.variant === "hidden") {
    for (let i = 0; i < value; i++) moveEntityToSnap(scene, free[i].id, LEAF_ID);
    return;
  }
  if (activity.variant === "spill") {
    const inLeft = free.filter((e) => e.occupies === SHELL_LEFT);
    const inRight = free.filter((e) => e.occupies === SHELL_RIGHT);
    for (let i = inLeft.length; i < value; i++) moveEntityToSnap(scene, inRight[i - inLeft.length].id, SHELL_LEFT);
    for (let i = value; i < inLeft.length; i++) moveEntityToSnap(scene, inLeft[i].id, SHELL_RIGHT);
    return;
  }
  for (let i = 0; i < value; i++) moveEntityToSnap(scene, free[i].id, `cell-${activity.addend + i}`);
}

/**
 * The answer key, and a neighbouring value the same board can hold. A spill's key is the left shell of
 * one correct split; its miss is the shown split (`addend` on the left), which is never a new way.
 */
export function keyAndMiss(activity: ActivityOf<"make_ten">): [number, number] {
  const key = numberKey(activity);
  if (activity.variant === "spill") return [key, activity.addend];
  return [key, key - 1];
}
