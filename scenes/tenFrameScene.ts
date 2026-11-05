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
 * The Wave 1a kinds start the same board differently:
 *   scatter  Firefly Count: exactly `target` fireflies scattered in a dusk meadow beside the frame
 *            (seeded by `scatterSeed`). Tapping one sends it into the next space, so the frame is a
 *            count organiser; the graded answer is the numeral the child picks (`NumberChoice`), and
 *            this scene's count is what the organiser holds.
 *   fill_to  One More Banana: `prefill` bananas start in the basket as REMOVABLE pieces
 *            ({@link placePrefill}, after `createScene`), so a tap sends one back to the tray.
 *   join     Hop On the Log: `prefill` frogs sit on the log as LOCKED pieces ({@link lockedPrefill})
 *            that count in the total; the frogs that hop on wait in the pond, one under each space.
 * Every kind's answer is the whole frame: every occupied cell, prefill included.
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

import type { Activity, ActivityOf, CpaLevel } from "../core/types";
import { numberKey, type Answer } from "../player/kernel";
import { type Scene, type Entity, type SnapTarget, createScene, moveEntityToSnap, tapEntity } from "../interaction/scene";
import { CELL, CELLS_PER_FRAME, cellLayout, canvasSize } from "../manipulatives/layout";
import { markSize, sceneTier, type SceneTier } from "./tier";
import { lockedPrefill, placePrefill } from "./prefill";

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
/** Distance between the tray's rows. */
const TRAY_ROW_PITCH = COUNTER_R * 2 + 12;

/** How many counters fit in one tray row: the rows are as wide as the frame. */
function trayPerRow(frames: 1 | 2): number {
  const { width } = canvasSize(frames);
  return Math.max(1, Math.floor((width - COUNTER_R) / TRAY_PITCH));
}

/**
 * The box the whole tray takes below the frame, every counter at full size: every home a counter can
 * be sent back to lies inside it. The stage fits a board to where its pieces START, so a board that
 * starts with some of the tray already in the cells (One More Banana) passes this box as part of its
 * drawn bounds; otherwise a banana taken out of the basket would land below the fitted board, over the
 * Done button or off the screen.
 */
export function trayBox(frames: 1 | 2, supply: number = frames * CELLS_PER_FRAME): { x: number; y: number; w: number; h: number } {
  const { width, height } = canvasSize(frames);
  const rows = Math.max(1, Math.ceil(supply / trayPerRow(frames)));
  return { x: 0, y: height + TRAY_GAP - COUNTER_R, w: width, h: (rows - 1) * TRAY_ROW_PITCH + COUNTER_R * 2 };
}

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
  const { height } = canvasSize(frames);
  const perRow = trayPerRow(frames);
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
        y: trayTop + row * TRAY_ROW_PITCH,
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

// ---- Firefly Count: the dusk meadow ------------------------------------------------------------

/**
 * Where the scattered fireflies wait: a meadow to the right of the frame, so the board stays wide and
 * low on a landscape tablet. Fireflies sit on a staggered grid of {@link MEADOW.cols} x
 * {@link MEADOW.rows} spots (odd rows shifted half a step), each nudged by up to {@link MEADOW.jitter}
 * px, so a scatter never looks like rows yet no two fireflies ever overlap (neighbours stay at least
 * 48 px apart; a firefly is 44 px across).
 */
export const MEADOW = {
  /** Gap between the frame's right edge and the meadow. */
  gap: 28,
  /** Margin inside the meadow around the outermost spots. */
  margin: 30,
  cols: 5,
  rows: 3,
  /** Distance between spots in a row, and between rows. */
  dx: 66,
  dy: 60,
  /** The most a firefly is nudged off its spot, each way. */
  jitter: 7,
} as const;

/** The meadow's drawn box, in scene px (the decor paints the dusk sky inside it). */
export function meadowBox(): { x: number; y: number; w: number; h: number } {
  const { width } = canvasSize(1);
  return {
    x: width + MEADOW.gap,
    y: 0,
    w: MEADOW.margin * 2 + (MEADOW.cols - 1) * MEADOW.dx + MEADOW.dx / 2,
    h: MEADOW.margin * 2 + (MEADOW.rows - 1) * MEADOW.dy,
  };
}

/**
 * A small seeded generator (mulberry32): the same `scatterSeed` always gives the same scatter, so an
 * item looks the same every time it is shown, in tests and on every device.
 */
function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** `count` firefly positions in the meadow for a seed: distinct spots, each nudged, in reading order. */
export function scatterPositions(count: number, seed: number): { x: number; y: number }[] {
  const box = meadowBox();
  const spots: { x: number; y: number }[] = [];
  for (let row = 0; row < MEADOW.rows; row++) {
    for (let col = 0; col < MEADOW.cols; col++) {
      spots.push({
        x: box.x + MEADOW.margin + col * MEADOW.dx + (row % 2 === 1 ? MEADOW.dx / 2 : 0),
        y: box.y + MEADOW.margin + row * MEADOW.dy,
      });
    }
  }
  const random = seeded(seed);
  for (let i = spots.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1)); // Fisher-Yates, seeded
    [spots[i], spots[j]] = [spots[j], spots[i]];
  }
  const nudge = () => Math.round((random() * 2 - 1) * MEADOW.jitter);
  return spots
    .slice(0, count)
    .map((p) => ({ x: p.x + nudge(), y: p.y + nudge() }))
    .sort((a, b) => a.y - b.y || a.x - b.x);
}

/**
 * The scattered fireflies, exactly `target` of them, in reading order. Each is named by a letter
 * ("counter A", which the stage reads as "firefly A"), not a number: the last number in a row of
 * names would say the count, which is the question.
 */
function buildScatter(target: number, seed: number, tier: SceneTier): Entity[] {
  const r = markSize(COUNTER_R, tier);
  return scatterPositions(target, seed).map((pos, i) => ({
    id: `counter-${i}`,
    kind: "counter",
    pos,
    shape: { type: "circle", r },
    draggable: true,
    occupies: null,
    a11yLabel: `counter ${String.fromCharCode(65 + i)}`,
    tabIndexOrder: i,
  }));
}

// ---- Hop On the Log: the pond under the log ------------------------------------------------------

/**
 * The frogs waiting to hop on: one under each empty space of the log (as the make-ten raft's tray), so
 * ArrowUp from a frog aims straight at its space. An empty space on the bottom row puts its frog on a
 * second row of the pond. There are as many frogs as empty spaces, so the board never stops the child
 * at the answer: they decide how many hop on.
 */
function buildPond(emptyCells: readonly SnapTarget[], tier: SceneTier): Entity[] {
  const { height } = canvasSize(1);
  const r = markSize(COUNTER_R, tier);
  const topRowY = Math.min(...emptyCells.map((c) => c.pos.y));
  return emptyCells.map((cell, i) => ({
    id: `counter-${i}`,
    kind: "counter",
    pos: { x: cell.pos.x, y: height + TRAY_GAP + (cell.pos.y > topRowY ? 2 * r + 10 : 0) },
    shape: { type: "circle", r },
    draggable: true,
    occupies: null,
    a11yLabel: `counter ${i + 1}`,
    tabIndexOrder: i,
  }));
}

/**
 * The answer = number of cells currently occupied by a counter, prefill included (a removable banana
 * or a locked frog is part of "how many are there"). Counted via the snap occupants (capacity-1 cells),
 * which matches `gradeAnswer`'s `value === activity.target` check for every ten-frame kind.
 */
function countFilled(s: Scene): Answer {
  let value = 0;
  for (const snap of s.snaps) {
    if (snap.occupants.length > 0) value += 1;
  }
  return { kind: "count", value };
}

/**
 * Compose the ten-frame scene for an activity at a CPA level.
 *
 * Tiers: `concrete` lays out the story pieces (bananas, nuts for teen numbers, monkeys, fireflies,
 * little frogs); `pictorial` lays out the same cells, the same pieces and the same drag/tap moves with
 * counters shrunk to dot marks (the Stage draws them as plain dots). The answer rule is identical at
 * both tiers. `abstract` is answered on the AbstractPad (the sentence "5 + 2 = ?"), so the renderer
 * never builds a scene for it and {@link sceneTier} rejects it here.
 */
export function buildTenFrameScene(activity: Activity, cpaLevel: CpaLevel): Scene {
  const spec = asTenFrameBuild(activity);
  const tier = sceneTier(cpaLevel);
  const entities = new Map<string, Entity>();
  const add = (list: readonly Entity[]) => {
    for (const e of list) entities.set(e.id, e);
  };

  if (spec.variant === "scatter") {
    // The jar's spaces are not numbered either: the stage says "firefly J placed in <space>" as each
    // one flies in, and "cell 10" for the last would tell a screen-reader child the count.
    const space = tier === "pictorial" ? "a space in the ten-frame" : "a space in the jar";
    const snaps = buildCells(1).map((cell) => ({ ...cell, a11yLabel: space }));
    add(buildScatter(spec.target, spec.scatterSeed ?? 0, tier));
    return createScene({ entities, snaps, allowPan: false, deriveAnswer: countFilled });
  }

  if (spec.variant === "join") {
    const snaps = buildCells(1);
    const r = markSize(COUNTER_R, tier);
    add(
      lockedPrefill(snaps, spec.prefill ?? 0, (i) => ({
        id: `prefill-${i}`,
        kind: "counter",
        shape: { type: "circle", r },
        a11yLabel: `already on the log ${i + 1}`,
      })),
    );
    add(buildPond(snaps.filter((sn) => sn.occupants.length === 0), tier));
    return createScene({ entities, snaps, allowPan: false, deriveAnswer: countFilled });
  }

  if (spec.variant === "fill_to") {
    const snaps = buildCells(spec.frames);
    const supply = spec.frames * CELLS_PER_FRAME;
    const prefill = spec.prefill ?? 0;
    const tray = buildTray(spec.frames, supply, tier);
    // The bananas already in the basket are the last of the tray (their homes are its end, so the
    // tray the child sees is one unbroken run), and they come first in Tab order, in their cells' order.
    // They are named 1 to `prefill` in that order and the tray's go on from there, so a screen reader
    // never hears "banana 10" in a basket that holds one.
    const inBasket = tray.slice(supply - prefill);
    inBasket.forEach((e, i) => {
      e.tabIndexOrder = i;
      e.a11yLabel = `counter ${i + 1}`;
    });
    tray.slice(0, supply - prefill).forEach((e, i) => {
      e.tabIndexOrder = prefill + i;
      e.a11yLabel = `counter ${prefill + i + 1}`;
    });
    add(tray);
    // A one-less basket asks for a banana taken out, so the first-of-kind demonstration shows that move.
    const scene = createScene({ entities, snaps, allowPan: false, deriveAnswer: countFilled, demoTakesOut: prefill > spec.target });
    placePrefill(
      scene,
      inBasket.map((e, i) => ({ entityId: e.id, snapId: `cell-${i}` })),
    );
    return scene;
  }

  const chain = spec.layout === "chain" && spec.frames === 1;
  const snaps = chain ? buildChainCells() : buildCells(spec.frames);
  // One counter per cell so the supply never limits the child.
  const supply = spec.frames * CELLS_PER_FRAME;
  add(chain ? buildChainTray(tier) : buildTray(spec.frames, supply, tier));
  return createScene({ entities, snaps, allowPan: false, deriveAnswer: countFilled });
}

/**
 * Play the board to `value` the way a child would: send placed pieces back (the last first) while the
 * frame holds too many, then tap free pieces into the first open spaces until it holds `value`. A
 * locked piece is never moved. The CPA round-trip test (`sceneDerive.test.ts`) answers every item
 * through this, so each family knows how its own board is solved.
 */
export function solveTo(scene: Scene, _activity: ActivityOf<"ten_frame_build">, value: number): void {
  const filled = () => scene.snaps.filter((s) => s.occupants.length > 0);
  for (const snap of filled().reverse()) {
    if (filled().length <= value) break;
    const piece = scene.entities.get(snap.occupants[0]);
    if (piece !== undefined && piece.draggable) tapEntity(scene, piece.id);
  }
  for (const piece of [...scene.entities.values()]) {
    if (filled().length >= value) break;
    if (!piece.draggable || piece.kind !== "counter" || piece.occupies !== null) continue;
    const open = scene.snaps.find((s) => s.occupants.length === 0 && s.accepts.includes(piece.kind));
    if (open === undefined) break;
    moveEntityToSnap(scene, piece.id, open.id);
  }
}

/**
 * The answer key, and a wrong value the same board can hold: one under the key, except One More
 * Banana, which tries the other way (one less for one more, and back), the miss that kind names.
 */
export function keyAndMiss(activity: ActivityOf<"ten_frame_build">): [number, number] {
  const key = numberKey(activity);
  if (activity.variant === "fill_to") return [key, 2 * (activity.prefill ?? 0) - key];
  return [key, key - 1];
}
