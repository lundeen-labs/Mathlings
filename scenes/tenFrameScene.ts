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
 * Build the tray of draggable counters below the frame. We supply one counter per
 * cell (`frames*10`) so the child always has enough to reach any target without
 * running out, and a never-placed counter's drag-miss reverts to its tray "home"
 * (the kernel records `_homeX/_homeY` on {@link import("../interaction/scene").beginDrag}).
 * Counters are laid out in rows the same width as the frame.
 */
function buildTray(frames: 1 | 2, supply: number): Entity[] {
  const { width, height } = canvasSize(frames);
  const perRow = Math.max(1, Math.floor((width - COUNTER_R) / TRAY_PITCH));
  const trayTop = height + TRAY_GAP;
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
      shape: { type: "circle", r: COUNTER_R },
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
 * Compose the ten-frame scene for an activity at a CPA level.
 *
 * cpaLevel branching: `concrete` is the full draggable-counter runtime (the
 * primary path and the only one the engine currently emits at K-2 entry). The
 * param is accepted and threaded for all levels so the adapter can pass it down,
 * but the pictorial/abstract VISUAL variants are a follow-up (see TODO below) —
 * we deliberately render the same draggable scene rather than fake a finished
 * pictorial/abstract surface.
 *
 * TODO(cpa): pictorial → render cells pre-filled with non-draggable drawn dots up
 * to `target` (a "count what's shown" read, no tray); abstract → a single numeral
 * read-out with a keypad commit. Both are additive: a different entity/snap build
 * keyed on `cpaLevel`, same `deriveAnswer` contract. Tracked for the CPA pass.
 */
export function buildTenFrameScene(activity: Activity, cpaLevel: CpaLevel): Scene {
  const spec = asTenFrameBuild(activity);
  // cpaLevel is threaded; concrete is the implemented visual. See TODO(cpa) above.
  void cpaLevel;

  const snaps = buildCells(spec.frames);
  // One counter per cell so the supply never limits the child.
  const supply = spec.frames * CELLS_PER_FRAME;
  const counters = buildTray(spec.frames, supply);

  const entities = new Map<string, Entity>();
  for (const c of counters) entities.set(c.id, c);

  /**
   * The answer = number of cells currently occupied by a counter. We count via the
   * snap occupants (capacity-1 cells), which is exactly the placed-counter count,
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
