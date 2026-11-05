/**
 * Scene builder for the pan-balance manipulative — the data the new `interaction/`
 * runtime plays. Mirrors the REFERENCE ten-frame port ({@link import("./tenFrameScene").buildTenFrameScene}):
 * it turns a `balance_equation` {@link Activity} into a pure {@link Scene} (one pan =
 * a high-capacity magnetic snap target on the MISSING side, a tray of draggable
 * `weight` entities, and a `deriveAnswer` that reports how many weights sit on the pan).
 * The adapter component ({@link import("../manipulatives/BalanceScale").default})
 * feeds this to {@link import("../interaction/useInteraction").useInteraction}; the
 * kernel owns all gesture/keyboard behavior, so this file is just geometry + the
 * answer rule + the balance read-out the adapter surfaces as text.
 *
 * Direct-manipulation model (replaces the old +/- stepper): the child DRAGS a weight
 * from the tray onto the missing pan. The pan is one snap that `accepts: ["weight"]`
 * with capacity high enough for any K-2 key; dropping inside its magnetic radius snaps
 * the weight to the pan and marks it occupied. The committed answer is the number of
 * weights currently on the pan — identical to what the old renderer produced, so
 * `gradeAnswer` (value === evalExpr(activity[activity.missing])) is unchanged.
 *
 * The KNOWN side (the fixed weights, e.g. `3 + 4`) is described to the adapter via
 * {@link asBalance} (`shownValue` + `shownLabel`) and rendered as static/labelled text;
 * the "balanced / needs more / too many" state is derived from the pan occupant count
 * and surfaced by the adapter as text + `aria-live` (never color alone).
 *
 * When the unknown is ONE number inside the missing side's sum (`term`: Swap Sides
 * `3 + 5 = 5 + ?`, Mystery Stone `? + 3 = 8`), the missing pan opens already holding the
 * known number of that sum as LOCKED stones (`draggable: false`, `data.locked = 1`, the
 * Make Ten pre-fill model). They are real occupants of the pan, so the seesaw's physics
 * weighs them (the beam tips by the total on each side) and the read-out compares the
 * pan's total with the known side; `deriveAnswer` counts only the stones the CHILD put
 * on, which is `balanceAnswer` exactly when the seesaw is level.
 */

import type { Activity, CpaLevel } from "../core/types";
import type { Answer } from "../player/kernel";
import { type Scene, type Entity, type SnapTarget, arrangeOccupants, createScene } from "../interaction/scene"; // arrangeOccupants: lay the locked stones on the pan floor
import {
  asBalance,
  type BalanceSpec,
  SCENE_H,
  PIVOT_X,
  PIVOT_Y,
  BEAM_HALF,
  PAN_DROP,
  DISC_R,
} from "../manipulatives/balanceLayout";
import { sceneTier, type SceneTier } from "./tier";

/** The stable id of the single missing-side pan snap. */
export const PAN_SNAP_ID = "missing-pan";

/** Weight disc radius for the draggable entities (matches the layout's disc size). */
const WEIGHT_R = DISC_R + 4; // a touch larger than a stacked disc so it's grabbable
/** Pictorial weights are plain dots the size of the known side's drawn dots. */
const DOT_R = DISC_R + 1;

/**
 * Magnetic capture radius for the pan. Generous so an imprecise child drop still
 * clicks onto the pan plate — the "magnetic snap" the spec calls for.
 */
const PAN_SNAP_R = 84;

/** Drawn footprint of the pan's resting area; its bottom edge is the pan plate. */
const PAN_ZONE = { w: 128, h: 96 } as const;

/** Pan capacity — comfortably above any K-2 balance key (teens at most). */
const PAN_CAPACITY = 20;

/** Gap between the bottom of the scene and the tray row of weights. */
const TRAY_GAP = 26;
/** Horizontal pitch of weights laid out in the tray. */
const TRAY_PITCH = WEIGHT_R * 2 + 10;

/**
 * Pan-center x for a side. The beam runs ±{@link BEAM_HALF} from {@link PIVOT_X};
 * each pan hangs {@link PAN_DROP} below its beam end.
 */
function panCenter(side: "left" | "right"): { x: number; y: number } {
  const x = side === "left" ? PIVOT_X - BEAM_HALF : PIVOT_X + BEAM_HALF;
  return { x, y: PIVOT_Y + PAN_DROP };
}

/** Narrow the activity union to the balance variant (reuses {@link asBalance}). */
function asBalanceBuild(activity: Activity): BalanceSpec {
  // asBalance throws on the wrong type, matching the ten-frame port's guard.
  return asBalance(activity);
}

/** The single missing-side pan as a high-capacity weight snap at the pan center. */
function buildPan(missing: "left" | "right"): SnapTarget {
  const { x, y } = panCenter(missing);
  return {
    id: PAN_SNAP_ID,
    // Zone centre sits half a zone above the plate so stones rest ON the pan.
    pos: { x, y: y - PAN_ZONE.h / 2 },
    size: { w: PAN_ZONE.w, h: PAN_ZONE.h },
    radius: PAN_SNAP_R,
    capacity: PAN_CAPACITY,
    occupants: [],
    accepts: ["weight"],
    a11yLabel: "balance pan",
  };
}

/** Weights per tray row before stacking downward. */
const TRAY_PER_ROW = 4;

/**
 * Build the tray of draggable weights below the scene, CENTERED under the missing
 * pan's x. Centering matters for the keyboard path: the DOM mirror's ArrowUp aims at
 * the nearest accepting snap that is *dominantly above* the held entity (|dy| ≥ |dx|),
 * so the tray must sit roughly under the pan for ArrowUp to reach it. We supply more
 * than any K-2 key needs so the child never runs out; a missed drop reverts a weight
 * to its tray "home" (the kernel records `_homeX/_homeY` on
 * {@link import("../interaction/scene").beginDrag}).
 */
function buildTray(supply: number, panX: number, tier: SceneTier): Entity[] {
  const r = tier === "pictorial" ? DOT_R : WEIGHT_R;
  const trayTop = SCENE_H + TRAY_GAP;
  const perRow = Math.min(TRAY_PER_ROW, supply);
  const rowWidth = (perRow - 1) * TRAY_PITCH;
  const startX = panX - rowWidth / 2;
  const weights: Entity[] = [];
  for (let i = 0; i < supply; i++) {
    const row = Math.floor(i / perRow);
    const col = i % perRow;
    weights.push({
      id: `weight-${i}`,
      kind: "weight",
      pos: {
        x: startX + col * TRAY_PITCH,
        y: trayTop + row * (WEIGHT_R * 2 + 10),
      },
      shape: { type: "circle", r },
      draggable: true,
      occupies: null,
      a11yLabel: `weight ${i + 1}`,
      // Stable forward Tab order after the pan.
      tabIndexOrder: i,
    });
  }
  return weights;
}

/**
 * Compose the balance scene for an activity at a CPA level.
 *
 * Tiers: `concrete` is a wooden seesaw with stones; `pictorial` keeps the same pan,
 * the same tray and the same moves with each stone drawn as a plain dot (the
 * renderer draws the scale as a line drawing and the known side as the same dots).
 * The answer rule is identical at both tiers. `abstract` is answered on the
 * AbstractPad ("3 + 4 = ?"), so the renderer never builds a scene for it and
 * {@link sceneTier} rejects it here.
 */
export function buildBalanceScene(activity: Activity, cpaLevel: CpaLevel): Scene {
  const spec = asBalanceBuild(activity);
  const tier = sceneTier(cpaLevel);

  const pan = buildPan(spec.missing);
  // Supply enough to reach the key with headroom (the pan must reach `shownValue` in all), and never
  // more than the pan can still take once the locked stones are on it.
  const supply = Math.min(PAN_CAPACITY - spec.lockedCount, Math.max(spec.shownValue + 4, 12));
  const weights = buildTray(supply, pan.pos.x, tier);
  const locked = buildLocked(spec.lockedCount, pan, tier, supply); // the known number already on the pan (none unless `term`)

  const entities = new Map<string, Entity>();
  for (const w of weights) entities.set(w.id, w);
  for (const w of locked) entities.set(w.id, w); // the locked stones are scene pieces too, so the physics weighs them
  pan.occupants.push(...locked.map((w) => w.id)); // they already rest on the pan

  /**
   * The answer = the number of weights the CHILD put on the missing pan: the pan's
   * occupants minus the locked ones it opened with. With no locked stones this is every
   * occupant, as before. It equals `balanceAnswer` (the whole side, or the one number of
   * its sum) exactly when the seesaw is level, matching `gradeAnswer`'s check.
   */
  const deriveAnswer = (s: Scene): Answer => {
    const p = s.snaps.find((sn) => sn.id === PAN_SNAP_ID); // the missing pan
    const added = p ? p.occupants.filter((id) => !s.entities.get(id)?.data?.locked).length : 0; // only the child's stones
    return { kind: "count", value: added }; // the answer is how many stones the child added
  };

  const scene = createScene({ entities, snaps: [pan], allowPan: false, deriveAnswer }); // version 0, origins recorded
  arrangeOccupants(scene, pan); // the locked stones sit on the pan floor in rows, where the child sees them
  return scene; // hand back the finished scene
}

/**
 * The stones already on the missing pan when the unknown is one number of its sum: `count` locked
 * weights (`draggable: false`, `data.locked = 1`), listed as the pan's occupants by the caller and
 * laid on its floor by `arrangeOccupants`. Inputs: how many, the pan, the tier (dot size at the
 * pictorial tier) and the tray's size (their tab order comes after it; they are never tabbable).
 * Returns the entities; no side effects.
 */
function buildLocked(count: number, pan: SnapTarget, tier: SceneTier, after: number): Entity[] {
  const r = tier === "pictorial" ? DOT_R : WEIGHT_R; // the same size as the stones the child moves
  const out: Entity[] = []; // the locked stones
  for (let i = 0; i < count; i++) { // one locked stone per stone already on the pan
    out.push({ // add the locked stone to the list
      id: `locked-${i}`, // stable id, apart from the tray's `weight-n`
      kind: "weight", // a stone like the rest: it weighs one on the beam
      pos: { x: pan.pos.x, y: pan.pos.y }, // on the pan (arrangeOccupants moves it to its row)
      shape: { type: "circle", r }, // round, like the tray's stones
      draggable: false, // it stays where it is
      occupies: PAN_SNAP_ID, // already on the missing pan
      a11yLabel: `weight ${i + 1} already on the pan`, // named, though a locked piece is drawn aria-hidden
      tabIndexOrder: after + i, // after every tray stone
      data: { locked: 1 }, // never moved by a tap, a drag or the keyboard, and never counted as the child's
    });
  }
  return out; // hand back the locked stones
}
