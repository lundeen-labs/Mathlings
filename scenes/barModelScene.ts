/**
 * Scene builder for Coral Garden's bar model (`bar_model`): a part-part-whole story problem.
 *
 * The board is the bar model drawn as anemone rooms: the long WHOLE room on top, and the two PART
 * rooms under it, side by side. Each part's number sits in a bubble at its left and the whole's above it (the unknown in an
 * open clam "?"). The known parts are their schools of fish, already home in their rooms (locked:
 * `draggable:false`, `data.locked = 1`). The unknown box is the one drop zone: the child swims fish
 * from the tray into it, one per fish counted. A known whole has its number and no fish, so a missing
 * part is found by counting on from the known part up to the whole, not by counting holes.
 *
 * deriveAnswer counts the child's fish in the unknown box, which is exactly the number `gradeAnswer`
 * checks (`barKey`). The tray always holds more fish than the key, so the board never gives it away.
 *
 * Tiers: `concrete` draws fish and anemone rooms; `pictorial` the same boxes, moves and answer as a
 * bar drawing with dots (the Stage's pictorial skins). `abstract` is the AbstractPad sentence.
 */

import type { Activity, CpaLevel } from "../core/types";
import type { Answer } from "../player/kernel";
import { type Entity, type Scene, type SnapTarget, arrangeOccupants, createScene } from "../interaction/scene";
import { barKey, barSnapId, barUnknownSlot, barWhole, type BarModel, type BarSlot } from "../core/garden";
import { markSize, sceneTier, type SceneTier } from "./tier";

/** A fish piece (scene px). */
export const FISH = { w: 40, h: 30 } as const;
/** The boxes' height: two rows of fish. */
const BOX_H = 80;
/** The bubble column at the left of each box, and its centre x. */
const BUBBLE_X = 24;
/** The whole room spans both part rooms and the bubble between them. */
export const WHOLE_BOX = { x: 52, w: 536, cy: 96, h: BOX_H } as const;
/** The whole's number sits above the middle of its room, clear of the floating Map and sound buttons in the top corners. */
const WHOLE_BUBBLE_Y = 14;
/** The two part rooms, with a bubble at the left of each (part 1's bubble sits between the rooms). */
export const PART_BOXES = [
  { x: 52, w: 240, cy: 208, h: BOX_H, bubbleX: BUBBLE_X },
  { x: 348, w: 240, cy: 208, h: BOX_H, bubbleX: 320 },
] as const;
/** The tray of fish under the bar. */
const TRAY_TOP = 282;
const TRAY_PITCH = 50;
const TRAY_PER_ROW = 10;
/** The rightmost edge of the board (for the decor bounds). */
export const BAR_SCENE_W = WHOLE_BOX.x + WHOLE_BOX.w;

function asBar(activity: Activity): BarModel {
  if (activity.type !== "bar_model") throw new Error(`buildBarModelScene received a ${activity.type} activity`);
  return activity;
}

/** The box geometry of a slot: its centre and size. */
export function barBox(slot: BarSlot): { cx: number; cy: number; w: number; h: number; bubbleX: number; bubbleY: number } {
  if (slot === "whole") {
    const cx = WHOLE_BOX.x + WHOLE_BOX.w / 2;
    return { cx, cy: WHOLE_BOX.cy, w: WHOLE_BOX.w, h: WHOLE_BOX.h, bubbleX: cx, bubbleY: WHOLE_BUBBLE_Y };
  }
  const b = PART_BOXES[slot];
  return { cx: b.x + b.w / 2, cy: b.cy, w: b.w, h: b.h, bubbleX: b.bubbleX, bubbleY: b.cy };
}

/** The number each box shows in its bubble: its value, or "?" for the unknown. */
export function barLabels(a: BarModel): Record<"whole" | "0" | "1", number | "?"> {
  const unknown = barUnknownSlot(a);
  const show = (slot: BarSlot, v: number) => (slot === unknown ? "?" : v);
  return { whole: show("whole", barWhole(a)), "0": show(0, a.parts[0]), "1": show(1, a.parts[1]) };
}

function zone(slot: BarSlot, open: boolean, label: string): SnapTarget {
  const b = barBox(slot);
  return {
    id: barSnapId(slot),
    pos: { x: b.cx, y: b.cy },
    size: { w: b.w, h: b.h },
    radius: Math.max(b.w, b.h) / 2,
    capacity: open ? 20 : 0,
    occupants: [],
    accepts: open ? ["counter"] : [], // only the unknown box takes fish
    a11yLabel: label,
  };
}

const NAMES: Record<"whole" | "0" | "1", string> = { whole: "the whole room", "0": "the first part room", "1": "the second part room" };

export function buildBarModelScene(activity: Activity, cpaLevel: CpaLevel): Scene {
  const a = asBar(activity);
  const tier: SceneTier = sceneTier(cpaLevel);
  const unknown = barUnknownSlot(a);
  const labels = barLabels(a);
  const w = markSize(FISH.w, tier);
  const h = markSize(FISH.h, tier);

  const snaps: SnapTarget[] = (["whole", 0, 1] as const).map((slot) => {
    const key = String(slot) as "whole" | "0" | "1";
    const value = labels[key];
    return zone(slot, slot === unknown, `${NAMES[key]}, ${value === "?" ? "how many? the fish go here" : value}`);
  });

  const entities = new Map<string, Entity>();
  // The known parts' schools, already home in their rooms (locked).
  for (const part of [0, 1] as const) {
    if (part === unknown) continue;
    const snap = snaps.find((s) => s.id === barSnapId(part))!;
    snap.capacity = a.parts[part];
    for (let i = 0; i < a.parts[part]; i++) {
      const id = `school-${part}-${i}`;
      entities.set(id, {
        id,
        kind: "counter",
        pos: { ...snap.pos },
        shape: { type: "rect", w, h },
        draggable: false,
        occupies: snap.id,
        a11yLabel: `fish ${i + 1} of the ${part === 0 ? "first" : "second"} school`,
        tabIndexOrder: -1,
        data: { locked: 1, fish: part },
      });
      snap.occupants.push(id);
    }
  }
  // The tray: more fish than the answer needs, so the board never tells it.
  const supply = Math.min(20, Math.max(barKey(a) + 3, 10));
  const perRow = Math.min(TRAY_PER_ROW, supply);
  const startX = WHOLE_BOX.x + WHOLE_BOX.w / 2 - ((perRow - 1) * TRAY_PITCH) / 2;
  for (let i = 0; i < supply; i++) {
    const id = `counter-${i}`;
    entities.set(id, {
      id,
      kind: "counter",
      pos: { x: startX + (i % perRow) * TRAY_PITCH, y: TRAY_TOP + Math.floor(i / perRow) * (FISH.h + 14) },
      shape: { type: "rect", w, h },
      draggable: true,
      occupies: null,
      a11yLabel: `counter ${i + 1}`,
      tabIndexOrder: i,
      // the fish that swim in: the missing part's own school, or both schools in turn for the whole
      data: { fish: unknown === "whole" ? i % 2 : unknown },
    });
  }

  const scene = createScene({
    entities,
    snaps,
    allowPan: false,
    deriveAnswer: (s: Scene): Answer => {
      const open = s.snaps.find((sn) => sn.id === barSnapId(unknown));
      const value = open ? open.occupants.filter((id) => s.entities.get(id)?.data?.locked !== 1).length : 0;
      return { kind: "count", value };
    },
  });
  for (const snap of scene.snaps) arrangeOccupants(scene, snap); // the known schools rest on their rooms' floors
  return scene;
}
