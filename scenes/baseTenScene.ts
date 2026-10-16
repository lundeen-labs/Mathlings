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
 * Answer derivation: `{ kind: "compose", tens, ones }` where
 *   tens = rods sitting in the tens zone, ones = units sitting in the ones zone.
 * `gradeAnswer` marks correct when `tens * 10 + ones === activity.value`, so the
 * regroup must keep `tens*10 + ones` invariant (see {@link regroupOnesZone}).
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
  createScene,
  moveEntityToSnap,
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
  ];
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
  const width = BUILD_W;
  const rodShape = { type: "rect" as const, w: tier === "pictorial" ? STICK_W : ROD_W, h: ROD_H };
  const unitSide = markSize(UNIT, tier);
  const trayTop = PAD + 24 + ZONE_H + TRAY_GAP + ROD_H / 2;
  const pieces: Entity[] = [];

  const rodSupply = MAX_PLACE; // 9
  const unitSupply = 10; // exactly one group-of-ten worth
  const perRow = Math.max(1, Math.floor((width - UNIT) / TRAY_PITCH));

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
  // rod y is a centre: the last rod row ends half a rod below it
  const unitTop = trayTop + (Math.ceil(rodSupply / perRow) - 1) * (ROD_H + 12) + ROD_H / 2 + 16 + UNIT / 2;
  for (let i = 0; i < unitSupply; i++) {
    const row = Math.floor(i / perRow);
    const col = i % perRow;
    pieces.push({
      id: `unit-src-${i}`,
      kind: "unit",
      pos: { x: UNIT / 2 + col * TRAY_PITCH, y: unitTop + row * (UNIT + 12) },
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
 */
function countZones(s: Scene): { tens: number; ones: number } {
  const tensZone = s.snaps.find((sn) => sn.id === TENS_ZONE);
  const onesZone = s.snaps.find((sn) => sn.id === ONES_ZONE);
  const tens = tensZone?.occupants.length ?? 0;
  const ones = onesZone?.occupants.length ?? 0;
  return { tens, ones };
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
 */
export function regroupOnesZone(s: Scene): boolean {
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
    rod.shape = trayTen !== undefined ? { ...trayTen.shape } : { type: "rect", w: ROD_W, h: ROD_H };
    rod.a11yLabel = "ten rod (ten ones joined)";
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

  const snaps = buildZones();
  const tray = buildTray(tier);

  const entities = new Map<string, Entity>();
  for (const piece of tray) entities.set(piece.id, piece);

  const deriveAnswer = (s: Scene): Answer => {
    // Defensive: collapse a full ones zone before reading, so a commit immediately
    // after the tenth drop still reports the carried value (the runtime also
    // regroups on each placement via the adapter, but reading is the source of truth).
    regroupOnesZone(s);
    const { tens, ones } = countZones(s);
    return { kind: "compose", tens, ones };
  };

  return createScene({ entities, snaps, allowPan: false, deriveAnswer });
}
