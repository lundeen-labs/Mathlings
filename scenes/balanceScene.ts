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
 * `gradeAnswer` (value === answerKey(activity), the missing side's value) is unchanged.
 *
 * The KNOWN side (the fixed weights, e.g. `3 + 4`) is described to the adapter via
 * {@link asBalance} (`shownValue` + `shownLabel`) and rendered as static/labelled text;
 * the "balanced / needs more / too many" state is derived from the pan occupant count
 * and surfaced by the adapter as text + `aria-live` (never color alone).
 *
 * An unknown OPERAND (Swap Sides "3 + 5 = 5 + ?", Mystery Stone "3 + ? = 8" / "8 − ? = 5") keeps the
 * same one pan, starting with the missing side's known number on it ({@link BalanceSpec}.mode):
 *   add   the known operand's stones lie on the pan, locked ({@link lockedPrefill}); the child adds the
 *         unknown operand's stones from a tray on the board's right, under the floor, and the answer
 *         counts only those;
 *   take  the first number's stones lie on the pan, removable ({@link placePrefill}); the child takes
 *         stones off, and the answer is how many came off. A stone taken off waits in a basket on the
 *         board's right ({@link takeBasket}; {@link boardBounds} keeps it on the fitted board, in sight
 *         and countable).
 * Either way the pan's whole load is that side's value, so the beam levels exactly when the box is
 * right. "? − 3 = 5" has no pan that can hold it and is played only as the sentence; building a
 * scene for it is a wiring error.
 */

import type { Activity, ActivityOf, CpaLevel } from "../core/types";
import { answerKey, type Answer } from "../player/kernel";
import { type Scene, type Entity, type SnapTarget, arrangeOccupants, createScene, moveEntityToSnap, tapEntity } from "../interaction/scene";
import {
  asBalance,
  type BalanceSpec,
  SCENE_H,
  SCENE_W,
  PIVOT_X,
  PIVOT_Y,
  BEAM_HALF,
  PAN_DROP,
  DISC_R,
} from "../manipulatives/balanceLayout";
import { sceneTier, type SceneTier } from "./tier";
import { lockedPrefill, placePrefill } from "./prefill";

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

/**
 * The baseline of an operand board's missing-side label ("5 + ?", "8 − ?"), in its pan's frame: just
 * above the pan's drop zone, so the zone (a white box at the pictorial tier) never covers it. The label
 * hangs with the pan, as the zone does.
 */
export const MISSING_LABEL_Y = PIVOT_Y + PAN_DROP - PAN_ZONE.h - 10;

/** Pan capacity — comfortably above any K-2 balance key (teens at most). */
const PAN_CAPACITY = 20;

/** Gap between the bottom of the scene and the tray row of weights. */
const TRAY_GAP = 26;
/** Horizontal pitch of weights laid out in the tray. */
const TRAY_PITCH = WEIGHT_R * 2 + 10;
/** The y of the tray's first row, just under the seesaw's floor. */
const TRAY_TOP = SCENE_H + TRAY_GAP;
/** Vertical pitch of the tray's rows. */
const ROW_PITCH = WEIGHT_R * 2 + 10;
/** Stones per row on an operand board's bank: its tray, or the basket a take-away pan's stones are taken off into. */
const TAKE_PER_ROW = 4;
/** How far the bank (and the basket drawn round it) reaches past the centres of the stones on it (a stone's radius and a margin). */
const BASKET_PAD = WEIGHT_R + 9;
/**
 * The x of the bank rows' first stone: one stone's pitch right of the seesaw's middle. Measured in the
 * browser, the guide's hint and correction panels reach scene x 224 on a 1024 x 768 screen (172 at
 * 1180 x 820), so the bank's first stone starts past 235 and four to a row keep the board no wider.
 */
const TAKE_LEFT = PIVOT_X + 10 + BASKET_PAD + TRAY_PITCH;
/** Stones a sum's operand board offers: more than any total its two numbers make (ten at most), so every miss stays reachable. */
const ADD_SUPPLY = 12;

/** One box in scene coordinates. */
export interface BoardBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Where the `i`-th of `n` stones on the bank of an operand board waits: on the right half of the board,
 * just under the floor, in rows of four. On a take-away pan these are the spots in the basket the stones
 * taken off go into; on a sum's operand board, the tray of stones to put on the pan. The right, whichever
 * pan is missing, because the guide's bubble and the hint and correction panels open over the board's
 * lower left: the stones must stay in sight and countable, since a count of them is the answer. A stone is
 * aimed at the pan with the arrow that points that way (up, or left from the far end).
 */
function bankSpot(i: number, n: number): { x: number; y: number } {
  const perRow = Math.min(TAKE_PER_ROW, n);
  return { x: TAKE_LEFT + (i % perRow) * TRAY_PITCH, y: TRAY_TOP + Math.floor(i / perRow) * ROW_PITCH };
}

/**
 * The stones a sum's operand board offers to put on the pan: {@link ADD_SUPPLY}, within the pan's room.
 * Enough for the key with headroom and for the whole other side (the total-in-box miss), and three rows
 * of four at most, so the bank never grows down under the read-out.
 */
function addSupply(spec: BalanceSpec): number {
  return Math.min(PAN_CAPACITY - spec.start, ADD_SUPPLY);
}

/**
 * The box round an operand board's bank spots ({@link bankSpot}): the basket on a take-away pan, the
 * tray's place on a sum's operand board. Null on the legacy whole-side board, whose tray stays under its
 * pan, and on a board that is played only as the sentence.
 */
function bankBox(activity: Activity): BoardBox | null {
  const spec = asBalance(activity);
  const operand = spec.missingLabel !== "?";
  const n = !operand ? 0 : spec.mode === "take" ? spec.start : spec.mode === "add" ? addSupply(spec) : 0;
  if (n === 0) return null;
  const lastOfRow = bankSpot(Math.min(TAKE_PER_ROW, n) - 1, n);
  const last = bankSpot(n - 1, n);
  return {
    x: TAKE_LEFT - BASKET_PAD,
    y: TRAY_TOP - BASKET_PAD,
    w: lastOfRow.x - TAKE_LEFT + 2 * BASKET_PAD,
    h: last.y - TRAY_TOP + 2 * BASKET_PAD,
  };
}

/** The basket the stones taken off a take-away pan go into (the box round their spots), or null on any other board. */
export function takeBasket(activity: Activity): BoardBox | null {
  return asBalance(activity).mode === "take" ? bankBox(activity) : null;
}

/**
 * The part of the board the Stage must fit beyond where the pieces first stand: the seesaw (its
 * labels above the beam down to the floor), and on an operand board also its bank: the tray's place, or
 * on a take-away pan the basket the stones taken off go into. Those stones start on the pan, so without
 * it the Stage, which measures the first layout, would fit the board without the basket and the stones
 * taken off would land outside it, over the Done button and the read-out.
 */
export function boardBounds(activity: Activity): BoardBox {
  // (The renderer raises the top further on an operand board, for its missing-side label riding a risen pan.)
  const top = PIVOT_Y - 82;
  const bank = bankBox(activity);
  const bottom = bank === null ? SCENE_H : bank.y + bank.h + 4;
  const right = bank === null ? SCENE_W : Math.max(SCENE_W, bank.x + bank.w + 4);
  return { x: 0, y: top, w: right, h: bottom - top };
}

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
  const trayTop = TRAY_TOP;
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
        y: trayTop + row * ROW_PITCH,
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
  if (spec.mode === "none") throw new Error(`${activity.id}: "${spec.missingLabel}" is played only as the number sentence`);
  if (spec.mode === "take") return buildTakeScene(spec, tier);

  const pan = buildPan(spec.missing);
  // The known operand's stones, already on the pan (none for a whole missing side).
  const given = lockedPrefill(Array.from({ length: spec.start }, () => pan), spec.start, (i) => ({
    id: `given-${i}`,
    kind: "weight",
    shape: { type: "circle", r: tier === "pictorial" ? DOT_R : WEIGHT_R },
    a11yLabel: `stone already on the pan ${i + 1}`,
  }));
  // Supply enough to reach the key with headroom, without passing the pan's capacity. A whole missing
  // side keeps its legacy tray under the pan; an operand board's tray waits on the bank (`bankSpot`),
  // clear of the guide's corner whichever pan is missing.
  const operand = spec.missingLabel !== "?";
  const supply = operand ? addSupply(spec) : Math.min(PAN_CAPACITY - spec.start, Math.max(spec.key + 4, 12));
  const tray = buildTray(supply, pan.pos.x, tier);
  const weights = operand ? tray.map((w, i) => ({ ...w, pos: bankSpot(i, supply) })) : tray;

  const entities = new Map<string, Entity>();
  for (const g of given) entities.set(g.id, g);
  for (const w of weights) entities.set(w.id, w);

  /**
   * The answer = number of weights the child put on the missing pan: the pan's occupants, less the
   * locked stones that were given. With nothing given that is every stone on the pan, which matches
   * `gradeAnswer`'s `value === answerKey(activity)` check.
   */
  const deriveAnswer = (s: Scene): Answer => ({ kind: "count", value: onPan(s, false) });

  const scene = createScene({ entities, snaps: [pan], allowPan: false, deriveAnswer });
  if (spec.start > 0) arrangeOccupants(scene, pan); // the given stones rest on the pan, not on one point
  return scene;
}

/** The weights on the missing pan: `all` of them, or only the ones the child put there (not the given ones). */
function onPan(s: Scene, all: boolean): number {
  const p = s.snaps.find((sn) => sn.id === PAN_SNAP_ID);
  if (p === undefined) return 0;
  return all ? p.occupants.length : p.occupants.filter((id) => s.entities.get(id)?.data?.locked !== 1).length;
}

/**
 * "8 − ? = 5": the pan starts with the first number's stones (removable, each with its spot in the
 * basket), and the answer is how many the child took off.
 */
function buildTakeScene(spec: BalanceSpec, tier: SceneTier): Scene {
  const pan = buildPan(spec.missing);
  const weights = buildTray(spec.start, pan.pos.x, tier).map((w, i) => ({ ...w, pos: bankSpot(i, spec.start) }));
  const entities = new Map<string, Entity>();
  for (const w of weights) entities.set(w.id, w);
  const deriveAnswer = (s: Scene): Answer => ({ kind: "count", value: spec.start - onPan(s, true) });
  // Taking stones off is the board's only move, so the first-of-kind demonstration takes one off too.
  const scene = createScene({ entities, snaps: [pan], allowPan: false, deriveAnswer, homeLabel: "in the basket", demoTakesOut: true });
  // After createScene, so each stone keeps its tray spot as the place a tap sends it back to.
  placePrefill(scene, weights.map((w) => ({ entityId: w.id, snapId: PAN_SNAP_ID })));
  return scene;
}

/**
 * Play the board to `value` the way a child would: `value` weights onto the missing pan, or, on a
 * take-away pan, `value` weights taken off it. Used by the CPA round-trip test.
 */
export function solveTo(scene: Scene, activity: ActivityOf<"balance_equation">, value: number): void {
  const weights = [...scene.entities.values()].filter((e) => e.kind === "weight" && e.draggable);
  if (asBalance(activity).mode === "take") {
    // A tap on a stone on the pan sends it back to its tray spot: one stone taken off.
    for (let i = 0; i < value; i++) tapEntity(scene, weights[i].id);
    return;
  }
  for (let i = 0; i < value; i++) moveEntityToSnap(scene, weights[i].id, PAN_SNAP_ID);
}

/** The answer key, and a neighbouring value the same board can hold. */
export function keyAndMiss(activity: ActivityOf<"balance_equation">): [number, number] {
  const key = answerKey(activity);
  // A take-away pan holds only its first number's stones, so the miss is one fewer taken off.
  if (asBalance(activity).mode === "take") return [key, key - 1];
  return [key, key + 1];
}
