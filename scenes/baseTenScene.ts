/**
 * Scene builder for the base-ten place-value manipulative — the data the new
 * `interaction/` runtime plays. Ported from the legacy stepper renderer to the
 * direct-manipulation model that mirrors the REFERENCE ten-frame port
 * ({@link import("./tenFrameScene").buildTenFrameScene}).
 *
 * Direct-manipulation model (replaces the old +/- tens/ones steppers): the child
 * DRAGS rods and unit-cubes from a tray into two drop zones —
 *   - a TENS ZONE   (capacity {@link TENS_CAPACITY}, `accepts: ["rod"]`),
 *   - a ONES ZONE   (capacity 10, `accepts: ["unit"]`).
 * The capacity-10 ones zone is the place-value engine: the moment it fills with
 * ten unit cubes, {@link import("../interaction/snap").collapseGroupOfTen}
 * regroups them into a single rod (the manipulative *is* the concept of carrying),
 * and we relocate that rod into the TENS zone so the committed value is conserved
 * across the regroup (10 ones → 1 ten, value unchanged).
 *
 * A ten can also be BROKEN back into ten ones: drop it on the Ones zone (a third,
 * undrawn snap {@link BREAK_ZONE} lies over it and accepts tens). When the Ones zone
 * is empty, {@link settleBreakZone} replaces the ten with ten ones resting in the Ones
 * zone (each with a home in the tray, so it can be sent back); otherwise the ten goes
 * back to the Tens zone. The regroup above then waits for the child to drop a one into
 * a full Ones zone again, so a broken ten stays broken until they rebuild it.
 *
 * Answer derivation: `{ kind: "compose", tens, ones }` where
 *   tens = rods sitting in the tens zone (and a ten waiting in the break zone),
 *   ones = units sitting in the ones zone, with ten ones carried as a ten.
 * `gradeAnswer` marks correct when `tens * 10 + ones === activity.value`, so the
 * regroup and the break both keep `tens*10 + ones` invariant.
 *
 * Pattern note (matches tenFrameScene): (1) narrow the activity union with a guard
 * that throws on the wrong type; (2) build the SnapTargets from the renderer's
 * `baseTenLayout.ts`; (3) build the draggable tray entities; (4) return a
 * `createScene({...})` whose `deriveAnswer` maps zone occupancy → the {@link Answer}.
 */

import type { Activity, CpaLevel } from "../core/types";
import type { Answer } from "../player/kernel";
import {
  type Scene,
  type Entity,
  type SnapTarget,
  arrangeOccupants,
  bump,
  createScene,
  moveEntityToSnap,
  tapEntity,
} from "../interaction/scene";
import { collapseGroupOfTen } from "../interaction/snap";
import { asBaseTen, MAX_PLACE, UNIT, ROD_W, ROD_H, PAD } from "../manipulatives/baseTenLayout";
import { markSize, sceneTier, type SceneTier } from "./tier";

/**
 * Pictorial tens are drawn as STICKS: the same height as a tower of ten (so ten
 * squares still line up against one stick) but about half as wide.
 */
const STICK_W = Math.round(ROD_W * 0.55);

/** Ids the deriveAnswer + regroup logic key on (kept in one place so they can't drift). */
export const TENS_ZONE = "tens-zone";
export const ONES_ZONE = "ones-zone";
/** The undrawn snap over the Ones zone that takes a ten to break it into ones. */
export const BREAK_ZONE = "break-ten";

/**
 * Max rods the tens zone can hold. A canonical two-digit decomposition tops out at
 * 9 tens, and a group-of-ten collapse can add one more rod into this zone, so we
 * leave headroom (MAX_PLACE + 1) — the regroup is never blocked by a full zone.
 */
export const TENS_CAPACITY = MAX_PLACE + 1; // 10

/**
 * Drawn zone footprints. The tens zone holds a row of up to ten towers side by
 * side; the ones zone holds ten single blocks three to a row. The stage lays the
 * occupants out inside these (see `arrangeOccupants`), bottom row first.
 */
const ZONE_H = ROD_H + 16;
const TENS_W = TENS_CAPACITY_W();
const ONES_W = 3 * (UNIT + 6) + 6;
const ZONE_GAP_X = 48;
function TENS_CAPACITY_W(): number {
  return 10 * (ROD_W + 6) + 6;
}
/** Build-area width (both zones + the gap). The tray below spans the same width. */
const BUILD_W = PAD * 2 + TENS_W + ZONE_GAP_X + ONES_W;
/** Magnetic capture radius — reaches every corner of its zone, so any drop inside clicks in. */
const zoneRadius = (w: number) => Math.ceil(Math.hypot(w / 2, ZONE_H / 2)) + 8;

/** Gap below the build area where the tray of draggable source pieces lives. */
const TRAY_GAP = 28;
/** Horizontal pitch of tray pieces. */
const TRAY_PITCH = UNIT + 14;

/**
 * Build the two drop-zone snap targets. The tens zone sits on the left, the ones
 * zone to its right, both centered vertically on the rod height. Centers (not
 * top-lefts) so the magnetic snap aligns with where the backend draws the zone.
 */
function buildZones(): SnapTarget[] {
  const zoneY = PAD + 24 + ZONE_H / 2; // room above for the "Tens" / "Ones" caption
  const tensX = PAD + TENS_W / 2;
  const onesX = PAD + TENS_W + ZONE_GAP_X + ONES_W / 2;
  return [
    {
      id: TENS_ZONE,
      pos: { x: tensX, y: zoneY },
      radius: zoneRadius(TENS_W),
      capacity: TENS_CAPACITY,
      occupants: [],
      accepts: ["rod"],
      a11yLabel: "tens zone",
      size: { w: TENS_W, h: ZONE_H },
    },
    {
      id: ONES_ZONE,
      pos: { x: onesX, y: zoneY },
      radius: zoneRadius(ONES_W),
      size: { w: ONES_W, h: ZONE_H },
      // Capacity 10 is what arms the group-of-ten collapse (collapseGroupOfTen
      // only fires on a full capacity-10 snap of units).
      capacity: 10,
      occupants: [],
      accepts: ["unit"],
      a11yLabel: "ones zone",
    },
    {
      // Last in reading order, so tap-to-place sends a ten to the Tens zone first.
      id: BREAK_ZONE,
      pos: { x: onesX, y: zoneY },
      radius: zoneRadius(ONES_W),
      size: { w: ONES_W, h: ZONE_H },
      capacity: 1,
      occupants: [],
      accepts: ["rod"],
      a11yLabel: "ones zone, to break a ten into ten ones",
      drawnAs: ONES_ZONE,
    },
  ];
}

/** Rows of tray homes for ones: the ten supplied ones, then ten spare homes for ones broken out of a ten. */
const UNIT_HOMES = 20;

/** Where the tray's ones live (scene px centres), in tray order: ten supplied, then ten spare. */
export function unitHomes(): Array<{ x: number; y: number }> {
  const perRow = trayPerRow();
  const top = unitRowTop();
  return Array.from({ length: UNIT_HOMES }, (_, i) => ({
    x: UNIT / 2 + (i % perRow) * TRAY_PITCH,
    y: top + Math.floor(i / perRow) * (UNIT + 12),
  }));
}

/** The area the tray's homes cover, so the stage leaves room for the spare row. */
export function unitHomesBounds(): { x: number; y: number; w: number; h: number } {
  const homes = unitHomes();
  const x0 = Math.min(...homes.map((p) => p.x)) - UNIT / 2;
  const y0 = Math.min(...homes.map((p) => p.y)) - UNIT / 2;
  const x1 = Math.max(...homes.map((p) => p.x)) + UNIT / 2;
  const y1 = Math.max(...homes.map((p) => p.y)) + UNIT / 2;
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

function trayPerRow(): number {
  return Math.max(1, Math.floor((BUILD_W - UNIT) / TRAY_PITCH));
}

/** Centre y of the first row of ones, below the rows of tens. */
function unitRowTop(): number {
  const trayTop = PAD + 24 + ZONE_H + TRAY_GAP + ROD_H / 2;
  // rod y is a centre: the last rod row ends half a rod below it
  return trayTop + (Math.ceil(MAX_PLACE / trayPerRow()) - 1) * (ROD_H + 12) + ROD_H / 2 + 16 + UNIT / 2;
}

/**
 * Build the tray of draggable source pieces below the build area: a supply of rods
 * (to drop into the tens zone) and a supply of units (to drop into the ones zone).
 * We supply 9 rods (max tens) and 10 units (enough to trigger one full group-of-ten
 * per fill) so the child can always reach any 0..99 value. A dropped-nowhere piece
 * reverts to its tray home (`_homeX/_homeY` recorded on beginDrag).
 *
 * tabIndexOrder keeps a stable forward Tab order: rods first, then units.
 */
function buildTray(tier: SceneTier): Entity[] {
  const rodShape = { type: "rect" as const, w: tier === "pictorial" ? STICK_W : ROD_W, h: ROD_H };
  const unitSide = markSize(UNIT, tier);
  const trayTop = PAD + 24 + ZONE_H + TRAY_GAP + ROD_H / 2;
  const pieces: Entity[] = [];

  const rodSupply = MAX_PLACE; // 9
  const unitSupply = 10; // exactly one group-of-ten worth
  const perRow = trayPerRow();

  let tab = 0;
  // Rods row(s).
  for (let i = 0; i < rodSupply; i++) {
    const row = Math.floor(i / perRow);
    const col = i % perRow;
    pieces.push({
      id: `rod-src-${i}`,
      kind: "rod",
      pos: { x: ROD_W / 2 + col * TRAY_PITCH, y: trayTop + row * (ROD_H + 12) },
      shape: { ...rodShape },
      draggable: true,
      occupies: null,
      a11yLabel: `ten rod ${i + 1}`,
      tabIndexOrder: tab++,
    });
  }
  // Units row(s), placed below the rods.
  const homes = unitHomes();
  for (let i = 0; i < unitSupply; i++) {
    pieces.push({
      id: `unit-src-${i}`,
      kind: "unit",
      pos: { ...homes[i] },
      shape: { type: "rect", w: unitSide, h: unitSide },
      draggable: true,
      occupies: null,
      a11yLabel: `one cube ${i + 1}`,
      tabIndexOrder: tab++,
    });
  }
  return pieces;
}

/**
 * Count rods in the tens zone and units in the ones zone. Because the ones zone
 * only ever holds units (a collapsed rod is relocated OUT of it by
 * {@link regroupOnesZone}), and the tens zone only ever holds rods, this is the
 * exact place-value decomposition the child built.
 *
 * Bamboo Bundler (a loose board): the Ones zone is the tie ring, so ten sticks in it are a
 * tied bundle and count as a ten; sticks on the loose pile ({@link LOOSE_ZONE}) are never
 * carried, because nothing ties them. Ten or more there reads as ten or more ones, which
 * `gradeAnswer` marks wrong and `diagnose` names `pv.ten-not-unit`.
 */
function countZones(s: Scene): { tens: number; ones: number } {
  const occupied = (id: string) => s.snaps.find((sn) => sn.id === id)?.occupants.length ?? 0;
  // A ten waiting in the break zone is still a ten; ten ones are carried as a ten.
  const ones = occupied(ONES_ZONE);
  const loose = occupied(LOOSE_ZONE); // untied sticks on a loose board's pile (0 on every other board)
  return { tens: occupied(TENS_ZONE) + occupied(BREAK_ZONE) + Math.floor(ones / 10), ones: (ones % 10) + loose }; // loose sticks add as ones, never as a ten
}

// Scoped per Scene instance via WeakMap so sequential scenes and unit tests remain isolated and deterministic.
const splitSeqByScene = new WeakMap<Scene, number>();
function nextSplitSeq(s: Scene): number {
  const n = splitSeqByScene.get(s) ?? 0;
  splitSeqByScene.set(s, n + 1);
  return n;
}

/**
 * Act on a ten dropped on the Ones zone (it sits in {@link BREAK_ZONE}). With the Ones
 * zone empty and ten free homes in the tray, the ten is replaced by ten ones resting in
 * the Ones zone, each given a free tray home so a tap can send it back; the value is
 * unchanged (one ten = ten ones). Otherwise the ten goes back to the Tens zone (or, if
 * that is full, to its tray spot). Returns what happened, or null when the break zone is
 * empty.
 */
export function settleBreakZone(s: Scene, tier: SceneTier): "broken" | "returned" | null {
  if (isLooseScene(s)) return untieBundle(s, tier); // Bamboo Bundler: a bundle on the loose pile comes untied there
  const breakZone = s.snaps.find((sn) => sn.id === BREAK_ZONE);
  const onesZone = s.snaps.find((sn) => sn.id === ONES_ZONE);
  const rodId = breakZone?.occupants[0];
  if (breakZone === undefined || onesZone === undefined || rodId === undefined) return null;
  const rod = s.entities.get(rodId);
  if (rod === undefined) {
    breakZone.occupants = [];
    return null;
  }
  const taken = [...s.entities.values()]
    .filter((e) => e.kind === "unit")
    .map((e) => ({ x: e.data?._originX, y: e.data?._originY }));
  const free = unitHomes().filter((h) => !taken.some((t) => t.x === h.x && t.y === h.y));
  if (onesZone.occupants.length > 0 || free.length < 10) {
    const tens = s.snaps.find((sn) => sn.id === TENS_ZONE);
    if (tens !== undefined && tens.occupants.length < tens.capacity) moveEntityToSnap(s, rodId, TENS_ZONE);
    else tapEntity(s, rodId);
    return "returned";
  }
  breakZone.occupants = [];
  s.entities.delete(rodId);
  const side = markSize(UNIT, tier);
  let tab = Math.max(0, ...[...s.entities.values()].map((e) => e.tabIndexOrder)) + 1;
  const batch = nextSplitSeq(s);
  for (let i = 0; i < 10; i++) {
    const id = `unit-split-${batch}-${i}`;
    s.entities.set(id, {
      id,
      kind: "unit",
      pos: { x: onesZone.pos.x, y: onesZone.pos.y },
      shape: { type: "rect", w: side, h: side },
      draggable: true,
      occupies: ONES_ZONE,
      a11yLabel: `one cube ${i + 1} from a ten`,
      tabIndexOrder: tab++,
      data: { _originX: free[i].x, _originY: free[i].y },
    });
    onesZone.occupants.push(id);
  }
  arrangeOccupants(s, onesZone);
  bump(s);
  return "broken";
}

/**
 * Regroup the ones zone if it just filled to ten units (place-value carry).
 *
 * Counting invariant across the collapse (THE load-bearing detail):
 *   Before: tens = T,            ones = 10   → value = T*10 + 10
 *   collapseGroupOfTen replaces the 10 units with ONE rod that occupies the ONES
 *   zone, leaving: tens = T, ones-zone holds {one rod}. Counting units in the ones
 *   zone now gives 0, but the rod is in the WRONG zone — so we immediately
 *   `moveEntityToSnap` that rod into the TENS zone.
 *   After:  tens = T + 1,        ones = 0    → value = (T+1)*10 + 0 = T*10 + 10. ✓
 *
 * Net effect: value is conserved exactly (10 ones become 1 ten), and `deriveAnswer`
 * — which only counts rods-in-tens and units-in-ones — reads the correct value
 * before and after. Returns true if a regroup happened.
 *
 * On a loose board (Bamboo Bundler) the Ones zone is the tie ring: the ten sticks in it
 * become one tied bundle, drawn at `tier` (default concrete) and numbered for a screen
 * reader ("ten rod 2 (ten ones joined)", read as "bamboo bundle of ten 2 (ten sticks tied)").
 */
export function regroupOnesZone(s: Scene, tier: SceneTier = "concrete"): boolean {
  const onesZone = s.snaps.find((sn) => sn.id === ONES_ZONE);
  if (onesZone === undefined) return false;
  if (onesZone.occupants.length < 10) return false;
  // Only regroup a zone that is genuinely 10 units (not one already holding a rod).
  const allUnits = onesZone.occupants.every((id) => s.entities.get(id)?.kind === "unit");
  if (!allUnits) return false;

  collapseGroupOfTen(s, ONES_ZONE); // 10 units → 1 rod occupying the ones zone
  const rodId = onesZone.occupants[0]; // the freshly-spawned rod
  const rod = rodId !== undefined ? s.entities.get(rodId) : undefined;
  if (rod !== undefined && rod.kind === "rod") {
    // Same body as a tray ten (a tower when concrete, a stick when pictorial), so the
    // regrouped ten looks like every other ten at this tier.
    const trayTen = [...s.entities.values()].find((e) => e.kind === "rod" && e.id !== rodId);
    const loose = isLooseScene(s); // Bamboo Bundler: no tray tens, the bundle has its own body
    if (loose) { // loose board (Bamboo Bundler)
      rod.shape = bundleShape(tier); // ten sticks tied side by side, at this tier's size
      const bundles = [...s.entities.values()].filter((e) => e.kind === "rod").length; // this bundle included
      rod.a11yLabel = `ten rod ${bundles} (ten ones joined)`; // numbered, so every bundle has its own name
    } else { // tray-ten board
      // regrouped ten copies a tray ten's body, or a default rectangle
      rod.shape = trayTen !== undefined ? { ...trayTen.shape } : { type: "rect", w: ROD_W, h: ROD_H };
      rod.a11yLabel = "ten rod (ten ones joined)"; // name for a ten joined from ones
    }
    moveEntityToSnap(s, rodId, TENS_ZONE); // relocate the rod into the tens zone
  }
  return true;
}

/**
 * Compose the base-ten scene for an activity at a CPA level.
 *
 * Tiers: `concrete` builds with towers of ten and single blocks; `pictorial` keeps
 * the same two zones, the same tray, the same moves and the same ten-ones regroup,
 * with each ten drawn as a stick and each one as a small square. The answer rule is
 * identical at both tiers. `abstract` is answered on the AbstractPad ("30 + 4 = ?"),
 * so the renderer never builds a scene for it and {@link sceneTier} rejects it here.
 */
export function buildBaseTenScene(activity: Activity, cpaLevel: CpaLevel): Scene {
  asBaseTen(activity); // narrow + guard (throws on the wrong activity type)
  const tier = sceneTier(cpaLevel);
  if (activity.type === "base_ten_compose" && activity.loose === true) return buildLooseScene(activity.value, tier); // Bamboo Bundler: loose sticks only

  const snaps = buildZones();
  const tray = buildTray(tier);

  const entities = new Map<string, Entity>();
  for (const piece of tray) entities.set(piece.id, piece);

  const deriveAnswer = (s: Scene): Answer => {
    // Reads without changing the board: ten ones count as a ten (a commit right after
    // the tenth drop, or after a ten was broken, reports the carried value), and a ten
    // waiting in the break zone counts as a ten.
    const { tens, ones } = countZones(s);
    return { kind: "compose", tens, ones };
  };

  return createScene({ entities, snaps, allowPan: false, deriveAnswer });
}

// ---- Bamboo Bundler (#52): the loose board ----------------------------------
//
// The board opens with LOOSE single sticks only: no ready-made tens in the tray. Three places:
//   - the Bundles rack (TENS_ZONE, left), where tied bundles rest;
//   - the tie ring (ONES_ZONE, top right): the tenth stick dropped in it ties the ten into one
//     bundle (the same group-of-ten collapse as the build board), and the bundle moves to the rack;
//   - the loose pile (LOOSE_ZONE, under the ring): sticks lie here untied, as many as the child
//     puts there. Ten or more loose sticks are still ones (nothing tied them), so the answer then
//     carries ten or more ones and `gradeAnswer` asks for the bundle (`pv.ten-not-unit`).
// A bundle dropped on the loose pile comes untied into ten loose sticks there (BREAK_ZONE is laid
// over the pile), so an extra bundle can always be taken back apart.

/** The loose board's pile of untied sticks: single sticks lie here, none of them tied. */
export const LOOSE_ZONE = "loose-zone";

/** One loose bamboo stick, in scene px: a thin cane, one and not ten. */
const CANE_W = 14;
/** A loose stick's height in scene px. */
const CANE_H = 52;
/** A tied bundle, in scene px: ten sticks side by side with a vine round their middle. */
const BUNDLE_W = 44;
/** A tied bundle's height in scene px. */
const BUNDLE_H = 56;
/** The most bundles a loose board can make (a supply of 50 sticks), so the rack holds them all. */
export const LOOSE_MAX_TENS = 5;
/** The gap `arrangeOccupants` leaves between pieces in a zone (scene px). */
const CELL_GAP = 6;
/** Width of the Bundles rack: five bundles side by side. */
const RACK_W = LOOSE_MAX_TENS * (BUNDLE_W + CELL_GAP) + CELL_GAP;
/** Width of the tie ring: ten sticks standing side by side, the bundle they become. */
const RING_W = 10 * (CANE_W + CELL_GAP) + CELL_GAP;
/** Height of the top row (the Bundles rack and the tie ring): one bundle plus room round it. */
const ROW_H = BUNDLE_H + 16;
/** Height of the tie ring: the top row's height, so a stick stands in it with room round it. */
const RING_H = ROW_H;
/** Height of the loose pile under the ring: two rows of sticks (more squeeze in, overlapping). */
const PILE_H = 2 * (CANE_H + CELL_GAP) + CELL_GAP;
/** Space above a zone for its caption ("Tie ring", "Loose sticks"). */
const CAPTION_H = 24;
/** Gap between the tie ring and the caption of the loose pile below it. */
const RING_GAP_Y = 12;
/** Height of the Bundles rack: one row of bundles, level with the tie ring. */
const RACK_H = ROW_H;
/** Height of the right-hand column: the tie ring, the pile's caption and the pile under it. */
const COLUMN_H = RING_H + RING_GAP_Y + CAPTION_H + PILE_H;
/** Gap between the zones and the tray: wide enough that no zone's magnet reaches the tray's sticks. */
const LOOSE_TRAY_GAP = 48;
/** Horizontal pitch of the tray's sticks (wider than a stick, so each keeps its own press). */
const CANE_PITCH = 40;
/** Vertical pitch of the tray's rows of sticks. */
const CANE_ROW_PITCH = CANE_H + 12;
/** The width the zones span (rack, gap, ring); the tray spans the same. */
const LOOSE_SPAN_W = RACK_W + ZONE_GAP_X + RING_W;

/**
 * How many loose sticks the tray holds for a number: the next ten above it (23 has 30, 30 has 40,
 * 40 has 50). Always more than the number, so the child counts the sticks out instead of using them
 * all, and always room to tie one ten too many (a real mistake the board lets happen). Input: the
 * number to build. Returns the stick count. Throws when the number is beyond what the rack can hold
 * (a loose board builds 1 to 49), so a wrong item fails loudly instead of being unbuildable.
 */
export function looseSupply(value: number): number {
  if (!Number.isInteger(value) || value < 1 || value >= LOOSE_MAX_TENS * 10) { // reject numbers the rack cannot build
    throw new Error(`A loose base-ten board builds 1 to ${LOOSE_MAX_TENS * 10 - 1}, not ${value}`); // outside the rack's five bundles
  }
  return (Math.floor(value / 10) + 1) * 10; // the next ten above the number
}

/** One loose stick's body at a tier: a thin cane (concrete) or a short ink mark (pictorial). */
function caneShape(tier: SceneTier): { type: "rect"; w: number; h: number } {
  return { type: "rect", w: markSize(CANE_W, tier), h: markSize(CANE_H, tier) }; // marks are drawn smaller than story pieces
}

/** A tied bundle's body at a tier: ten canes with a vine (concrete), ten marks in a loop (pictorial). */
export function bundleShape(tier: SceneTier): { type: "rect"; w: number; h: number } {
  return { type: "rect", w: markSize(BUNDLE_W, tier), h: markSize(BUNDLE_H, tier) }; // the same scale as the loose sticks
}

/** True when a scene is a loose board (it has a loose pile). Input: the scene. */
export function isLooseScene(s: Scene): boolean {
  return s.snaps.some((sn) => sn.id === LOOSE_ZONE); // only the loose board lays out a pile
}

/** Centre y of the first row of the loose board's tray, under the zones. */
function looseTrayTop(): number {
  return PAD + CAPTION_H + COLUMN_H + LOOSE_TRAY_GAP + CANE_H / 2; // below the loose pile
}

/**
 * Where a loose board's tray sticks wait (scene px centres), in tray order, for `supply` sticks:
 * left to right, then the next row down. Each row is set against the board's right edge, so a short
 * last row sits under the tie ring and the pile (where the ones go) and clear of the guide's speech
 * bubble, which the play screen draws over the board's bottom left. Input: the supply. Returns one
 * home per stick.
 */
export function looseHomes(supply: number): Array<{ x: number; y: number }> {
  const perRow = Math.floor((LOOSE_SPAN_W - CANE_W) / CANE_PITCH) + 1; // sticks that fit across the span
  const right = PAD + LOOSE_SPAN_W - CANE_W / 2; // the centre of a row's last stick, at the board's right edge
  return Array.from({ length: supply }, (_, i) => { // one home per stick
    const row = Math.floor(i / perRow); // which row down the tray
    const inRow = Math.min(perRow, supply - row * perRow); // how many sticks this row holds
    const col = i % perRow; // the stick's place in its row, from the left
    return { // a home position for this stick
      x: right - (inRow - 1 - col) * CANE_PITCH, // counted back from the right edge
      y: looseTrayTop() + row * CANE_ROW_PITCH, // row down the tray
    };
  });
}

/** The area a loose board's tray covers, so the stage keeps room for every home. Input: the supply. */
export function looseHomesBounds(supply: number): { x: number; y: number; w: number; h: number } {
  const homes = looseHomes(supply); // every stick's waiting spot
  const x0 = Math.min(...homes.map((p) => p.x)) - CANE_W / 2; // left edge of the first column
  const y0 = Math.min(...homes.map((p) => p.y)) - CANE_H / 2; // top edge of the first row
  const x1 = Math.max(...homes.map((p) => p.x)) + CANE_W / 2; // right edge of the last column
  const y1 = Math.max(...homes.map((p) => p.y)) + CANE_H / 2; // bottom edge of the last row
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }; // the box round them
}

/** A zone's magnet radius: reaches every corner of its drawn box, plus a little. Inputs: the box. */
function cornerRadius(w: number, h: number): number {
  return Math.ceil(Math.hypot(w / 2, h / 2)) + 8; // half the diagonal, rounded up, and 8 px of give
}

/**
 * The loose board's four snaps, in tap order: the Bundles rack (takes a bundle), the tie ring
 * (takes a stick; ten tie into a bundle), the loose pile (takes any number of sticks) and the
 * undrawn untie spot over the pile (takes a bundle). A tap on a tray stick fills the tie ring
 * first, so tapping alone always ties every ten. Input: the supply (the pile can hold every stick).
 */
function buildLooseZones(supply: number): SnapTarget[] {
  const top = PAD + CAPTION_H; // the zones' top edge, under their captions
  const rackX = PAD + RACK_W / 2; // the rack's centre, on the left (tens to the left of ones)
  const ringX = PAD + RACK_W + ZONE_GAP_X + RING_W / 2; // the ring's centre, on the right
  const ringY = top + RING_H / 2; // the ring sits at the top of the right column
  const pileY = top + RING_H + RING_GAP_Y + CAPTION_H + PILE_H / 2; // the pile sits under it, below its caption
  const pileRadius = cornerRadius(RING_W, PILE_H); // reaches the pile's corners
  return [ // zones for the loose board
    {
      id: TENS_ZONE, // the Bundles rack: deriveAnswer counts it as tens
      pos: { x: rackX, y: top + RACK_H / 2 }, // centred on the rack's full height
      radius: cornerRadius(RACK_W, RACK_H), // a bundle dropped anywhere on the rack clicks in
      size: { w: RACK_W, h: RACK_H }, // drawn as a bamboo rack
      capacity: LOOSE_MAX_TENS, // every bundle the supply can make
      occupants: [], // empty: the board opens with loose sticks only
      accepts: ["rod"], // only tied bundles rest here
      a11yLabel: "bundles of ten", // read with how full it is
    },
    {
      id: ONES_ZONE, // the tie ring: ten sticks in it tie into one bundle (regroupOnesZone)
      pos: { x: ringX, y: ringY }, // top of the right column
      radius: cornerRadius(RING_W, RING_H), // a stick dropped anywhere in the ring clicks in
      size: { w: RING_W, h: RING_H }, // ten sticks side by side
      capacity: 10, // capacity 10 is what arms the group-of-ten collapse
      occupants: [], // empty at the start
      accepts: ["unit"], // loose sticks only
      a11yLabel: "tie ring, ten sticks tie into one bundle", // says what the ring does
    },
    {
      id: LOOSE_ZONE, // the loose pile: untied sticks, never carried
      pos: { x: ringX, y: pileY }, // under the ring
      radius: pileRadius, // reaches the pile's corners, never the tray (LOOSE_TRAY_GAP)
      size: { w: RING_W, h: PILE_H }, // two rows of sticks
      capacity: supply, // every stick could lie here loose
      occupants: [], // empty at the start
      accepts: ["unit"], // loose sticks only
      a11yLabel: "loose sticks", // read with how many lie there
    },
    {
      // Last in tap order, so a tap on a bundle never unties it; a drag or an aimed key drop does.
      id: BREAK_ZONE, // the undrawn untie spot over the pile
      pos: { x: ringX, y: pileY }, // the same place as the pile
      radius: pileRadius, // the same reach as the pile
      size: { w: RING_W, h: PILE_H }, // the same box as the pile
      capacity: 1, // one bundle at a time
      occupants: [], // empty until a bundle is dropped on the pile
      accepts: ["rod"], // bundles only
      a11yLabel: "loose sticks, to untie a bundle into ten sticks", // says what a drop here does
      drawnAs: LOOSE_ZONE, // drawn (and glowing) as the pile itself
    },
  ];
}

/**
 * The loose board's tray: `supply` single sticks and no tens, in tray order (Tab order follows).
 * Inputs: the supply and the tier (the sticks' size). Returns the stick entities, each at its home.
 */
function buildLooseTray(supply: number, tier: SceneTier): Entity[] {
  return looseHomes(supply).map((home, i) => ({ // one stick entity per home
    id: `unit-src-${i}`, // a tray stick
    kind: "unit" as const, // a one: the tie ring and the loose pile take it
    pos: { ...home }, // waits at its home (createScene records it as the origin)
    shape: caneShape(tier), // a cane, or an ink mark when pictorial
    draggable: true, // the child moves every stick
    occupies: null, // in the tray
    a11yLabel: `one cube ${i + 1}`, // the generic name; the stage reads it as "bamboo stick 3" or "mark 3"
    tabIndexOrder: i, // left to right, row by row
  }));
}

/**
 * Act on a bundle dropped on the loose pile (it sits in {@link BREAK_ZONE}): it comes untied into
 * ten loose sticks lying on the pile, each given a free tray home so a tap can send it back; the
 * value is unchanged (one ten = ten ones), but the ten is loose again. If the pile or the tray has
 * no room (never on a shipped board: the supply leaves ten homes free per bundle) the bundle goes
 * back to the rack. Inputs: the scene and the tier (the sticks' size). Mutates the scene. Returns
 * "broken" (untied), "returned", or null when no bundle is waiting.
 */
function untieBundle(s: Scene, tier: SceneTier): "broken" | "returned" | null {
  const spot = s.snaps.find((sn) => sn.id === BREAK_ZONE); // the untie spot
  const pile = s.snaps.find((sn) => sn.id === LOOSE_ZONE); // the loose pile under it
  const rodId = spot?.occupants[0]; // the bundle waiting there, if any
  if (spot === undefined || pile === undefined || rodId === undefined) return null; // nothing to untie
  if (s.entities.get(rodId) === undefined) { // bundle id no longer exists in the scene
    spot.occupants = []; // a stale id: clear the spot
    return null; // nothing happened
  }
  const supply = pile.capacity; // the pile can hold every stick, so its capacity is the supply
  const taken = [...s.entities.values()].filter((e) => e.kind === "unit").map((e) => ({ x: e.data?._originX, y: e.data?._originY })); // homes in use
  const free = looseHomes(supply).filter((h) => !taken.some((t) => t.x === h.x && t.y === h.y)); // homes no stick owns
  // pile or tray has no room for ten more sticks
  if (pile.occupants.length + 10 > pile.capacity || free.length < 10) {
    moveEntityToSnap(s, rodId, TENS_ZONE); // no room: the bundle goes back on the rack
    return "returned"; // bundle went back to the rack
  }
  spot.occupants = []; // the bundle leaves the untie spot
  s.entities.delete(rodId); // and is no longer a bundle
  let tab = Math.max(0, ...[...s.entities.values()].map((e) => e.tabIndexOrder)) + 1; // after every piece in Tab order
  const batch = nextSplitSeq(s); // this untying's id
  for (let i = 0; i < 10; i++) { // spawn ten loose sticks
    const id = `unit-split-${batch}-${i}`; // a stick from this bundle
    s.entities.set(id, { // add a loose stick to the scene
      id, // id of the new stick
      kind: "unit", // a loose one again
      pos: { x: pile.pos.x, y: pile.pos.y }, // on the pile (arranged below)
      shape: caneShape(tier), // the same body as a tray stick
      draggable: true, // it can be moved like any stick
      occupies: LOOSE_ZONE, // lying on the pile
      a11yLabel: `one cube ${i + 1} from a ten`, // read as "bamboo stick 3 from a bundle"
      tabIndexOrder: tab++, // after the rest
      data: { _originX: free[i].x, _originY: free[i].y }, // a free home in the tray, for a tap to send it to
    });
    pile.occupants.push(id); // the pile holds it
  }
  arrangeOccupants(s, pile); // lay the pile's sticks out in rows
  bump(s); // the board changed
  return "broken"; // bundle was untied
}

/**
 * Compose Bamboo Bundler's loose board for a number at a tier: the Bundles rack, the tie ring,
 * the loose pile and a tray of loose sticks (see {@link looseSupply}). The answer rule is the
 * build board's ({@link countZones}): bundles are tens, sticks in the ring and on the pile are
 * ones. Inputs: the number and the tier. Returns the scene.
 */
function buildLooseScene(value: number, tier: SceneTier): Scene {
  const supply = looseSupply(value); // the next ten above the number
  const entities = new Map<string, Entity>(); // the tray's sticks by id
  for (const stick of buildLooseTray(supply, tier)) entities.set(stick.id, stick); // every stick starts in the tray
  /** Reads the child's answer off the loose board.\nInput: the scene. Returns a compose answer with tens (bundles) and ones (ring and pile sticks). Changes nothing. */
  const deriveAnswer = (s: Scene): Answer => {
    const { tens, ones } = countZones(s); // bundles (and a full ring) are tens; ring and pile sticks are ones
    return { kind: "compose", tens, ones }; // the Answer gradeAnswer reads
  };
  return createScene({ entities, snaps: buildLooseZones(supply), allowPan: false, deriveAnswer }); // the board
}
