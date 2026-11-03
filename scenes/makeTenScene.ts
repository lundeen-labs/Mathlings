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
 */

import type { Activity, ActivityOf, CpaLevel } from "../core/types";
import { answerKey, type Answer } from "../player/kernel";
import { type Scene, type Entity, type SnapTarget, createScene, moveEntityToSnap } from "../interaction/scene";
import { CELL, CELLS_PER_FRAME, cellLayout, canvasSize } from "../manipulatives/layout";
import { markSize, sceneTier, type SceneTier } from "./tier";
import { lockedPrefill } from "./prefill";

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

/**
 * Compose the make-ten scene for an activity at a CPA level.
 *
 * Tiers: `concrete` shows the addend as locked coconuts on the raft and a tray of coconuts to
 * add; `pictorial` keeps the same cells, the same locked pre-fills and the same
 * drag/tap moves with every counter shrunk to a dot mark (the Stage draws locked
 * pre-fills as dashed light dots, added counters as solid dots). The answer rule is
 * identical at both tiers. `abstract` is answered on the AbstractPad ("6 + ? = 10"),
 * so the renderer never builds a scene for it and {@link sceneTier} rejects it here.
 */
export function buildMakeTenScene(activity: Activity, cpaLevel: CpaLevel): Scene {
  const spec = asMakeTen(activity);
  const tier = sceneTier(cpaLevel);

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
 * Play the board to `value` the way a child would: the first `value` tray counters into the empty
 * cells after the locked addend (cells `addend`, `addend + 1`, ...). Used by the CPA round-trip test.
 */
export function solveTo(scene: Scene, activity: ActivityOf<"make_ten">, value: number): void {
  const free = [...scene.entities.values()].filter((e) => e.draggable && e.kind === "counter");
  for (let i = 0; i < value; i++) moveEntityToSnap(scene, free[i].id, `cell-${activity.addend + i}`);
}

/** The answer key, and a neighbouring value the same board can hold. */
export function keyAndMiss(activity: ActivityOf<"make_ten">): [number, number] {
  const key = answerKey(activity);
  return [key, key - 1];
}
