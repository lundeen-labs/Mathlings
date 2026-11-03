import { describe, it, expect } from "vitest";
import { createScene, entityAt, tapEntity, type Entity, type Scene, type SnapTarget } from "../interaction/scene";
import { lockedPrefill, placePrefill } from "./prefill";

function cells(n: number): SnapTarget[] {
  return Array.from({ length: n }, (_, i) => ({
    id: `cell-${i}`,
    pos: { x: 40 + i * 60, y: 40 },
    radius: 30,
    capacity: 1,
    occupants: [],
    accepts: ["counter"],
    a11yLabel: `cell ${i + 1}`,
  }));
}

function trayCounters(n: number): Entity[] {
  return Array.from({ length: n }, (_, i) => ({
    id: `counter-${i}`,
    kind: "counter",
    pos: { x: 40 + i * 60, y: 200 },
    shape: { type: "circle", r: 20 },
    draggable: true,
    occupies: null,
    a11yLabel: `counter ${i + 1}`,
    tabIndexOrder: i,
  }));
}

function scene(snaps: SnapTarget[], entities: Entity[]): Scene {
  return createScene({
    entities: new Map(entities.map((e) => [e.id, e])),
    snaps,
    allowPan: false,
    deriveAnswer: (s) => ({ kind: "count", value: s.snaps.reduce((n, sn) => n + sn.occupants.length, 0) }),
  });
}

const piece = (i: number) => ({
  id: `prefill-${i}`,
  kind: "counter" as const,
  shape: { type: "circle" as const, r: 20 },
  a11yLabel: `already on the frame ${i + 1}`,
});

describe("lockedPrefill", () => {
  it("builds n locked pieces centred in the first n cells and fills those cells", () => {
    const snaps = cells(5);
    const locked = lockedPrefill(snaps, 3, piece);
    expect(locked).toHaveLength(3);
    locked.forEach((e, i) => {
      expect(e).toEqual({
        id: `prefill-${i}`,
        kind: "counter",
        pos: snaps[i].pos,
        shape: { type: "circle", r: 20 },
        draggable: false,
        occupies: `cell-${i}`,
        a11yLabel: `already on the frame ${i + 1}`,
        tabIndexOrder: -1,
        data: { locked: 1 },
      });
      expect(e.pos).not.toBe(snaps[i].pos); // a copy, so moving the piece never moves the cell
      expect(snaps[i].occupants).toEqual([`prefill-${i}`]);
    });
    expect(snaps.slice(3).every((c) => c.occupants.length === 0)).toBe(true);
  });

  it("builds nothing for n = 0", () => {
    const snaps = cells(2);
    expect(lockedPrefill(snaps, 0, piece)).toEqual([]);
    expect(snaps.every((c) => c.occupants.length === 0)).toBe(true);
  });

  it("a locked piece cannot be picked up or tapped away", () => {
    const snaps = cells(3);
    const s = scene(snaps, [...lockedPrefill(snaps, 2, piece), ...trayCounters(1)]);
    const locked = s.entities.get("prefill-0")!;
    expect(locked.data?._originX).toBeUndefined(); // createScene records origins for draggable pieces only
    expect(entityAt(s, locked.pos)).toBeNull();
    tapEntity(s, "prefill-0");
    expect(locked.occupies).toBe("cell-0");
    expect(snaps[0].occupants).toEqual(["prefill-0"]);
    expect(s.deriveAnswer(s)).toEqual({ kind: "count", value: 2 });
  });
});

describe("placePrefill", () => {
  it("puts removable pieces on their snaps after createScene, each keeping its tray origin", () => {
    const snaps = cells(3);
    const s = scene(snaps, trayCounters(3));
    const before = s.version;
    placePrefill(s, [
      { entityId: "counter-0", snapId: "cell-0" },
      { entityId: "counter-1", snapId: "cell-1" },
    ]);
    expect(s.version).toBeGreaterThan(before);
    expect(snaps[0].occupants).toEqual(["counter-0"]);
    expect(snaps[1].occupants).toEqual(["counter-1"]);
    const placed = s.entities.get("counter-1")!;
    expect(placed.occupies).toBe("cell-1");
    expect(placed.pos).toEqual(snaps[1].pos);
    expect(placed.data).toMatchObject({ _originX: 100, _originY: 200 });
    expect(s.deriveAnswer(s)).toEqual({ kind: "count", value: 2 });
  });

  it("a tap takes a removable piece off its snap and back to the tray", () => {
    const snaps = cells(3);
    const s = scene(snaps, trayCounters(3));
    placePrefill(s, [{ entityId: "counter-1", snapId: "cell-1" }]);
    tapEntity(s, "counter-1");
    const piece1 = s.entities.get("counter-1")!;
    expect(piece1.occupies).toBeNull();
    expect(piece1.pos).toEqual({ x: 100, y: 200 });
    expect(snaps[1].occupants).toEqual([]);
    expect(s.deriveAnswer(s)).toEqual({ kind: "count", value: 0 });
  });

  it("skips a move the snap refuses (full, or the wrong kind of piece)", () => {
    const snaps = cells(2);
    snaps[1].accepts = ["weight"];
    const s = scene(snaps, trayCounters(3));
    placePrefill(s, [
      { entityId: "counter-0", snapId: "cell-0" },
      { entityId: "counter-1", snapId: "cell-0" }, // cell-0 is now full
      { entityId: "counter-2", snapId: "cell-1" }, // cell-1 takes weights only
    ]);
    expect(snaps[0].occupants).toEqual(["counter-0"]);
    expect(snaps[1].occupants).toEqual([]);
    expect(s.entities.get("counter-1")!.occupies).toBeNull();
    expect(s.entities.get("counter-2")!.occupies).toBeNull();
  });
});
