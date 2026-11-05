import { describe, it, expect } from "vitest";
import type { Answer } from "../player/kernel";
import {
  createScene,
  bump,
  beginDrag,
  dragTo,
  endDrag,
  moveEntityToSnap,
  entityAt,
  onSceneEvent,
  type Entity,
  type Scene,
  type SceneEvent,
  type SnapTarget,
} from "./scene";

const noAnswer = (): Answer => ({ kind: "count", value: 0 });

const entity = (over: Partial<Entity> = {}): Entity => ({
  id: "e1",
  kind: "unit",
  pos: { x: 0, y: 0 },
  shape: { type: "circle", r: 10 },
  draggable: true,
  occupies: null,
  a11yLabel: "unit",
  tabIndexOrder: 0,
  ...over,
});

const snap = (over: Partial<SnapTarget> = {}): SnapTarget => ({
  id: "s1",
  pos: { x: 0, y: 0 },
  radius: 20,
  capacity: 1,
  occupants: [],
  accepts: ["unit"],
  a11yLabel: "cell",
  ...over,
});

const scene = (entities: Entity[], snaps: SnapTarget[] = []): Scene =>
  createScene({
    entities: new Map(entities.map((e) => [e.id, e])),
    snaps,
    allowPan: false,
    deriveAnswer: noAnswer,
  });

describe("scene — createScene / bump", () => {
  it("createScene starts version at 0", () => {
    const s = scene([entity()]);
    expect(s.version).toBe(0);
  });

  it("bump increments version", () => {
    const s = scene([entity()]);
    bump(s);
    bump(s);
    expect(s.version).toBe(2);
  });

  it("preserves entities, snaps, allowPan and deriveAnswer", () => {
    const s = scene([entity()], [snap()]);
    expect(s.entities.size).toBe(1);
    expect(s.snaps).toHaveLength(1);
    expect(s.allowPan).toBe(false);
    expect(s.deriveAnswer(s)).toEqual({ kind: "count", value: 0 });
  });
});

describe("scene — beginDrag", () => {
  it("vacates the snap the entity was sitting in and clears occupies", () => {
    const e = entity({ id: "e1", occupies: "s1", pos: { x: 0, y: 0 } });
    const sn = snap({ id: "s1", occupants: ["e1"] });
    const s = scene([e], [sn]);
    beginDrag(s, "e1");
    expect(e.occupies).toBeNull();
    expect(sn.occupants).not.toContain("e1");
    expect(s.version).toBe(1);
  });

  it("records a home position so a missed drag can revert", () => {
    const e = entity({ id: "e1", pos: { x: 12, y: 34 } });
    const s = scene([e]);
    beginDrag(s, "e1");
    dragTo(s, "e1", { x: 500, y: 500 });
    const result = endDrag(s, "e1"); // far from any snap → revert
    expect(result.snapId).toBeNull();
    expect(e.pos).toEqual({ x: 12, y: 34 });
  });
});

describe("scene — dragTo constraints", () => {
  it("axis constraint projects the point onto the segment", () => {
    const e = entity({
      id: "e1",
      constraint: { type: "axis", from: { x: 0, y: 0 }, to: { x: 100, y: 0 } },
    });
    const s = scene([e]);
    dragTo(s, "e1", { x: 40, y: 80 }); // off-axis → projects onto y=0
    expect(e.pos).toEqual({ x: 40, y: 0 });
    expect(s.version).toBe(1);
  });

  it("axis constraint clamps to the segment endpoints", () => {
    const e = entity({
      id: "e1",
      constraint: { type: "axis", from: { x: 0, y: 0 }, to: { x: 100, y: 0 } },
    });
    const s = scene([e]);
    dragTo(s, "e1", { x: 500, y: 0 });
    expect(e.pos).toEqual({ x: 100, y: 0 });
  });

  it("rect constraint clamps the point into the bounds", () => {
    const e = entity({
      id: "e1",
      constraint: { type: "rect", bounds: { x: 0, y: 0, w: 50, h: 50 } },
    });
    const s = scene([e]);
    dragTo(s, "e1", { x: 80, y: -10 });
    expect(e.pos).toEqual({ x: 50, y: 0 });
  });

  it("no constraint sets the position directly", () => {
    const e = entity({ id: "e1", constraint: { type: "none" } });
    const s = scene([e]);
    dragTo(s, "e1", { x: 7, y: 9 });
    expect(e.pos).toEqual({ x: 7, y: 9 });
  });
});

describe("scene — endDrag", () => {
  it("snaps when near an accepting target (occupies set, occupant pushed, pos centered)", () => {
    const e = entity({ id: "e1", pos: { x: 5, y: 5 } });
    const sn = snap({ id: "s1", pos: { x: 0, y: 0 }, radius: 20, accepts: ["unit"] });
    const s = scene([e], [sn]);
    beginDrag(s, "e1");
    dragTo(s, "e1", { x: 5, y: 5 });
    const result = endDrag(s, "e1");
    expect(result.snapId).toBe("s1");
    expect(e.occupies).toBe("s1");
    expect(sn.occupants).toContain("e1");
    expect(e.pos).toEqual({ x: 0, y: 0 });
  });

  it("reverts to home when no snap is in range", () => {
    const e = entity({ id: "e1", pos: { x: 0, y: 0 } });
    const sn = snap({ id: "s1", pos: { x: 1000, y: 1000 }, radius: 5 });
    const s = scene([e], [sn]);
    beginDrag(s, "e1");
    dragTo(s, "e1", { x: 300, y: 300 });
    const result = endDrag(s, "e1");
    expect(result.snapId).toBeNull();
    expect(e.occupies).toBeNull();
    expect(e.pos).toEqual({ x: 0, y: 0 });
  });
});

describe("scene — moveEntityToSnap (keyboard path)", () => {
  it("places into a snap that accepts the kind and has room", () => {
    const e = entity({ id: "e1", kind: "unit" });
    const sn = snap({ id: "s1", accepts: ["unit"], capacity: 1, occupants: [] });
    const s = scene([e], [sn]);
    moveEntityToSnap(s, "e1", "s1");
    expect(e.occupies).toBe("s1");
    expect(sn.occupants).toContain("e1");
    expect(e.pos).toEqual(sn.pos);
  });

  it("refuses a snap that does not accept the kind", () => {
    const e = entity({ id: "e1", kind: "rod" });
    const sn = snap({ id: "s1", accepts: ["unit"], capacity: 1 });
    const s = scene([e], [sn]);
    moveEntityToSnap(s, "e1", "s1");
    expect(e.occupies).toBeNull();
    expect(sn.occupants).not.toContain("e1");
  });

  it("refuses a full snap", () => {
    const e = entity({ id: "e2", kind: "unit" });
    const sn = snap({ id: "s1", accepts: ["unit"], capacity: 1, occupants: ["e1"] });
    const s = scene([e], [sn]);
    moveEntityToSnap(s, "e2", "s1");
    expect(e.occupies).toBeNull();
    expect(sn.occupants).toEqual(["e1"]);
  });

  it("a key move says so (a drop via the keyboard); a renderer's own silent move changes the scene the same way and says nothing", () => {
    const moves = (silent: boolean | undefined) => {
      const e = entity({ id: "e1", kind: "unit" });
      const from = snap({ id: "from", pos: { x: 0, y: 0 }, accepts: ["unit"], occupants: ["e1"] });
      const to = snap({ id: "to", pos: { x: 50, y: 0 }, accepts: ["unit"] });
      e.occupies = "from";
      const s = scene([e], [from, to]);
      const heard: SceneEvent[] = [];
      onSceneEvent(s, (ev) => heard.push(ev));
      moveEntityToSnap(s, "e1", "to", silent === undefined ? undefined : { silent });
      return { heard, version: s.version, at: e.pos, occupies: e.occupies, from: from.occupants, to: to.occupants };
    };
    const keyed = moves(undefined);
    expect(keyed.heard).toEqual([{ type: "drop", entityId: "e1", snapId: "to", via: "key" }]);
    expect(moves(false)).toEqual(keyed); // { silent: false } is the key move
    const quiet = moves(true);
    expect(quiet.heard).toEqual([]);
    expect({ ...quiet, heard: keyed.heard }).toEqual(keyed); // the same place, slots and version bump
    expect(quiet.version).toBe(1);
  });
});

describe("scene — entityAt topmost hit-test", () => {
  it("tests a piece where it is drawn when the scene says it is drawn away from its pos (a tilted pan)", () => {
    // two stones one above the other, both carried 34 px down by their pan
    const top = entity({ id: "top", pos: { x: 0, y: 0 }, shape: { type: "circle", r: 10 } });
    const below = entity({ id: "below", pos: { x: 0, y: 32 }, shape: { type: "circle", r: 10 } });
    const s = scene([top, below]);
    expect(entityAt(s, { x: 0, y: 34 })!.id).toBe("below"); // without the offset the drawn top stone picks the one below it
    s.hitOffset = () => ({ x: 0, y: 34 });
    expect(entityAt(s, { x: 0, y: 34 })!.id).toBe("top");
    expect(entityAt(s, { x: 0, y: 66 })!.id).toBe("below");
    expect(entityAt(s, { x: 0, y: -30 })).toBeNull(); // where nothing is drawn any more
  });

  it("hits a circle when the point is inside its radius", () => {
    const e = entity({ id: "e1", pos: { x: 0, y: 0 }, shape: { type: "circle", r: 10 } });
    const s = scene([e]);
    expect(entityAt(s, { x: 5, y: 0 })!.id).toBe("e1");
    expect(entityAt(s, { x: 50, y: 0 })).toBeNull();
  });

  it("hits a rect when the point is inside (pos is the center)", () => {
    const e = entity({
      id: "e1",
      pos: { x: 0, y: 0 },
      shape: { type: "rect", w: 20, h: 10 },
    });
    const s = scene([e]);
    expect(entityAt(s, { x: 9, y: 4 })!.id).toBe("e1"); // inside half-extent
    // A small piece is still a full 44px touch target (the box the stage draws).
    expect(entityAt(s, { x: 21, y: 21 })!.id).toBe("e1");
    expect(entityAt(s, { x: 23, y: 0 })).toBeNull(); // outside the 44px box
  });

  it("drawn always equals counted: a piece dragged OUT of a slot and dropped nowhere goes back to the tray", async () => {
    const { tapEntity } = await import("./scene");
    const s = scene([entity({ pos: { x: 200, y: 200 } })], [snap({ pos: { x: 0, y: 0 } })]);
    tapEntity(s, "e1"); // placed in s1
    beginDrag(s, "e1");
    dragTo(s, "e1", { x: 5000, y: 5000 });
    endDrag(s, "e1");
    expect(s.entities.get("e1")!.occupies).toBeNull();
    expect(s.snaps[0].occupants).toEqual([]);
    expect(s.entities.get("e1")!.pos).toEqual({ x: 200, y: 200 }); // its tray origin, not the slot
  });

  it("a piece with no tray (a regrouped ten) dragged out and dropped nowhere returns INTO its slot", () => {
    const s = createScene({
      entities: new Map(),
      snaps: [snap({ id: "z", capacity: 10 })],
      allowPan: false,
      deriveAnswer: noAnswer,
    });
    const rod = entity({ id: "rod", pos: { x: 0, y: 0 }, occupies: "z" });
    s.entities.set("rod", rod); // born in place: no _originX
    s.snaps[0].occupants.push("rod");
    beginDrag(s, "rod");
    dragTo(s, "rod", { x: 5000, y: 5000 });
    const r = endDrag(s, "rod");
    expect(r.snapId).toBe("z");
    expect(rod.occupies).toBe("z");
    expect(s.snaps[0].occupants).toEqual(["rod"]);
  });

  it("picks the topmost (highest tabIndexOrder) when shapes overlap", () => {
    const bottom = entity({ id: "bottom", tabIndexOrder: 0, shape: { type: "circle", r: 30 } });
    const top = entity({ id: "top", tabIndexOrder: 5, shape: { type: "circle", r: 30 } });
    const s = scene([bottom, top]);
    expect(entityAt(s, { x: 0, y: 0 })!.id).toBe("top");
  });

  it("ignores non-draggable entities", () => {
    const e = entity({ id: "e1", draggable: false, shape: { type: "circle", r: 10 } });
    const s = scene([e]);
    expect(entityAt(s, { x: 0, y: 0 })).toBeNull();
  });
});

describe("scene — events, tap-to-place, zone arrangement", () => {
  it("emits pickup on beginDrag and drop (with the snap) on endDrag", async () => {
    const { onSceneEvent } = await import("./scene");
    const s = scene([entity({ pos: { x: 0, y: 0 } })], [snap({ pos: { x: 5, y: 0 } })]);
    const seen: string[] = [];
    const off = onSceneEvent(s, (ev) => seen.push(ev.type === "drop" ? `drop:${ev.snapId}` : ev.type));
    beginDrag(s, "e1");
    endDrag(s, "e1");
    off();
    beginDrag(s, "e1");
    expect(seen).toEqual(["pickup", "drop:s1"]);
  });

  it("tapEntity places a free piece in the FIRST open snap in authored order, and a second tap sends it home", async () => {
    const { tapEntity } = await import("./scene");
    const s = scene(
      [entity({ pos: { x: 100, y: 100 } })],
      [snap({ id: "a", pos: { x: 90, y: 90 } }), snap({ id: "b", pos: { x: 0, y: 0 } })],
    );
    s.snaps[0].occupants.push("other");
    tapEntity(s, "e1");
    expect(s.entities.get("e1")!.occupies).toBe("b");
    expect(s.entities.get("e1")!.pos).toEqual({ x: 0, y: 0 });
    tapEntity(s, "e1");
    expect(s.entities.get("e1")!.occupies).toBeNull();
    expect(s.entities.get("e1")!.pos).toEqual({ x: 100, y: 100 });
  });

  it("tapEntity leaves axis-bound and locked pieces alone", async () => {
    const { tapEntity } = await import("./scene");
    const s = scene(
      [
        entity({ id: "m", constraint: { type: "axis", from: { x: 0, y: 0 }, to: { x: 9, y: 0 } } }),
        entity({ id: "l", data: { locked: 1 } }),
      ],
      [snap({ capacity: 5 })],
    );
    tapEntity(s, "m");
    tapEntity(s, "l");
    expect(s.snaps[0].occupants).toEqual([]);
  });

  it("a sized multi-slot zone lays its occupants out in rows from the bottom, re-flowing on removal", () => {
    const zone = snap({ id: "z", pos: { x: 100, y: 100 }, capacity: 10, size: { w: 60, h: 60 }, radius: 80 });
    const pieces = [0, 1, 2].map((i) =>
      entity({ id: `p${i}`, shape: { type: "rect", w: 20, h: 20 }, pos: { x: 100, y: 100 } }),
    );
    const s = scene(pieces, [zone]);
    for (const p of pieces) moveEntityToSnap(s, p.id, "z");
    const ys = pieces.map((p) => p.pos.y);
    const xs = pieces.map((p) => p.pos.x);
    expect(new Set(xs.map((x, i) => `${x},${ys[i]}`)).size).toBe(3); // no two on one point
    expect(ys[0]).toBeGreaterThan(100); // bottom row sits below the zone centre
    beginDrag(s, "p0"); // lifting one re-flows the rest
    expect(zone.occupants).toEqual(["p1", "p2"]);
    expect(pieces[1].pos.y).toBe(ys[0]);
  });
});
