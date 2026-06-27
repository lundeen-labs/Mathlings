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
  type Entity,
  type Scene,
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
});

describe("scene — entityAt topmost hit-test", () => {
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
    expect(entityAt(s, { x: 11, y: 0 })).toBeNull(); // outside half-width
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
