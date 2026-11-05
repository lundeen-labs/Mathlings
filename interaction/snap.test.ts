import { describe, it, expect } from "vitest";
import type { Answer } from "../player/kernel";
import { createScene, type Entity, type Scene, type SnapTarget } from "./scene";
import { resolveSnap, collapseGroupOfTen, breakRod } from "./snap";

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

const scene = (entities: Entity[], snaps: SnapTarget[]): Scene =>
  createScene({
    entities: new Map(entities.map((e) => [e.id, e])),
    snaps,
    allowPan: false,
    deriveAnswer: noAnswer,
  });

describe("resolveSnap — magnetic capture", () => {
  it("picks the nearest accepting, non-full target within radius", () => {
    const e = entity({ pos: { x: 12, y: 0 } });
    const near = snap({ id: "near", pos: { x: 10, y: 0 }, radius: 20 });
    const far = snap({ id: "far", pos: { x: 100, y: 0 }, radius: 20 });
    const s = scene([e], [far, near]);
    const r = resolveSnap(s, e);
    expect(r.snapId).toBe("near");
    expect(r.pos).toEqual({ x: 10, y: 0 });
  });

  it("catches a drop where a slot is drawn when the scene says it is drawn away from its pos (a tilted pan)", () => {
    // a pan hanging 34 px below where the level pan would hang, its radius 30
    const pan = snap({ id: "pan", pos: { x: 0, y: 0 }, radius: 30 });
    const lifted = entity({ pos: { x: 0, y: 6 } }); // lifted 28 px up off the pan as it is drawn
    const onIt = entity({ id: "e2", pos: { x: 0, y: 40 } }); // dropped onto the drawn pan
    const s = scene([lifted, onIt], [pan]);
    expect(resolveSnap(s, lifted).snapId).toBe("pan"); // measured from the level pan: caught, as before
    expect(resolveSnap(s, onIt).snapId).toBeNull(); // and a drop on the drawn pan, 40 px below the level one, missed
    s.snapOffset = (sn) => (sn.id === "pan" ? { x: 0, y: 34 } : { x: 0, y: 0 });
    expect(resolveSnap(s, lifted).snapId).toBe("pan"); // still within 30 of the drawn pan (28 away)
    lifted.pos = { x: 0, y: 2 }; // 32 px up off the drawn pan
    expect(resolveSnap(s, lifted).snapId).toBeNull(); // off it: what the child sees
    expect(resolveSnap(s, onIt)).toEqual({ snapId: "pan", pos: { x: 0, y: 0 } }); // placed at the slot's scene position
    s.snapOffset = () => ({ x: 0, y: 0 }); // a level pan: exactly the old rule
    expect(resolveSnap(s, lifted).snapId).toBe("pan");
  });

  it("returns null when outside every radius", () => {
    const e = entity({ pos: { x: 100, y: 100 } });
    const sn = snap({ id: "s1", pos: { x: 0, y: 0 }, radius: 5 });
    const s = scene([e], [sn]);
    const r = resolveSnap(s, e);
    expect(r.snapId).toBeNull();
    expect(r.pos).toEqual({ x: 100, y: 100 });
  });

  it("skips a full target", () => {
    const e = entity({ id: "e2", pos: { x: 0, y: 0 } });
    const sn = snap({ id: "s1", capacity: 1, occupants: ["e1"], radius: 50 });
    const s = scene([e], [sn]);
    expect(resolveSnap(s, e).snapId).toBeNull();
  });

  it("skips a target that does not accept the kind", () => {
    const e = entity({ kind: "rod", pos: { x: 0, y: 0 } });
    const sn = snap({ id: "s1", accepts: ["unit"], radius: 50 });
    const s = scene([e], [sn]);
    expect(resolveSnap(s, e).snapId).toBeNull();
  });

  it("breaks ties by nearest then snap id (deterministic)", () => {
    const e = entity({ pos: { x: 0, y: 0 } });
    const a = snap({ id: "a", pos: { x: 10, y: 0 }, radius: 50 });
    const b = snap({ id: "b", pos: { x: 10, y: 0 }, radius: 50 }); // equidistant
    const s = scene([e], [b, a]); // b listed first
    expect(resolveSnap(s, e).snapId).toBe("a"); // id tie-break wins
  });
});

describe("collapseGroupOfTen", () => {
  it("turns 10 units in a capacity-10 snap into 1 rod occupying it", () => {
    const units: Entity[] = [];
    for (let i = 0; i < 10; i++) {
      units.push(entity({ id: `u${i}`, kind: "unit", occupies: "ten" }));
    }
    const sn = snap({
      id: "ten",
      pos: { x: 5, y: 5 },
      capacity: 10,
      accepts: ["unit"],
      occupants: units.map((u) => u.id),
    });
    const s = scene(units, [sn]);
    collapseGroupOfTen(s, "ten");

    // 10 units gone
    for (let i = 0; i < 10; i++) expect(s.entities.has(`u${i}`)).toBe(false);
    // exactly one rod added, occupying the snap
    const rods = [...s.entities.values()].filter((e) => e.kind === "rod");
    expect(rods).toHaveLength(1);
    expect(rods[0].occupies).toBe("ten");
    expect(sn.occupants).toEqual([rods[0].id]);
  });

  it("does nothing when the snap is not full of units", () => {
    const u = entity({ id: "u0", kind: "unit", occupies: "ten" });
    const sn = snap({ id: "ten", capacity: 10, accepts: ["unit"], occupants: ["u0"] });
    const s = scene([u], [sn]);
    collapseGroupOfTen(s, "ten");
    expect(s.entities.has("u0")).toBe(true);
    expect([...s.entities.values()].some((e) => e.kind === "rod")).toBe(false);
  });
});

describe("breakRod", () => {
  it("removes the rod and spawns 10 free units near its position", () => {
    const rod = entity({ id: "r0", kind: "rod", pos: { x: 50, y: 50 }, occupies: "ten" });
    const sn = snap({ id: "ten", capacity: 10, accepts: ["unit"], occupants: ["r0"] });
    const s = scene([rod], [sn]);
    breakRod(s, "r0");

    expect(s.entities.has("r0")).toBe(false);
    const units = [...s.entities.values()].filter((e) => e.kind === "unit");
    expect(units).toHaveLength(10);
    // freed (in-hand): none occupy a snap, snap vacated
    expect(units.every((u) => u.occupies === null)).toBe(true);
    expect(sn.occupants).not.toContain("r0");
  });
});
