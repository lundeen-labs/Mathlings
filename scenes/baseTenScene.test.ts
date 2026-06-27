import { describe, it, expect } from "vitest";
import {
  buildBaseTenScene,
  regroupOnesZone,
  TENS_ZONE,
  ONES_ZONE,
  TENS_CAPACITY,
} from "./baseTenScene";
import { moveEntityToSnap, type Scene, type Entity } from "../interaction/scene";
import type { Activity } from "../core/types";

function makeActivity(value: number): Activity {
  return {
    id: "bt",
    type: "base_ten_compose",
    value,
    skills: ["place_value.compose"],
    cpa: "concrete",
    promptAudio: "a",
  };
}

/** Ids of all draggable rod source pieces. */
function rodSources(s: Scene): string[] {
  return [...s.entities.values()].filter((e) => e.kind === "rod" && e.id.startsWith("rod-src")).map((e) => e.id);
}
/** Ids of all draggable unit source pieces. */
function unitSources(s: Scene): string[] {
  return [...s.entities.values()].filter((e) => e.kind === "unit" && e.id.startsWith("unit-src")).map((e) => e.id);
}
function zone(s: Scene, id: string) {
  return s.snaps.find((sn) => sn.id === id)!;
}

describe("buildBaseTenScene", () => {
  it("rejects a non-base_ten activity", () => {
    const wrong = { ...makeActivity(0), type: "ten_frame_build" } as unknown as Activity;
    expect(() => buildBaseTenScene(wrong, "concrete")).toThrow(/received a ten_frame_build/);
  });

  it("builds a tens zone (accepts rods) and a ones zone (accepts units, capacity 10)", () => {
    const s = buildBaseTenScene(makeActivity(34), "concrete");
    const tens = zone(s, TENS_ZONE);
    const ones = zone(s, ONES_ZONE);
    expect(tens.accepts).toEqual(["rod"]);
    expect(tens.capacity).toBe(TENS_CAPACITY);
    expect(ones.accepts).toEqual(["unit"]);
    expect(ones.capacity).toBe(10);
  });

  it("supplies enough rods (9) and units (10) in the tray", () => {
    const s = buildBaseTenScene(makeActivity(99), "concrete");
    expect(rodSources(s).length).toBe(9);
    expect(unitSources(s).length).toBe(10);
  });

  it("an empty scene derives {tens:0, ones:0}", () => {
    const s = buildBaseTenScene(makeActivity(34), "concrete");
    expect(s.deriveAnswer(s)).toEqual({ kind: "compose", tens: 0, ones: 0 });
  });

  it("derives the composed value from placed rods + units", () => {
    const s = buildBaseTenScene(makeActivity(34), "concrete"); // 3 tens, 4 ones
    const rods = rodSources(s);
    const units = unitSources(s);
    for (let i = 0; i < 3; i++) moveEntityToSnap(s, rods[i], TENS_ZONE);
    for (let i = 0; i < 4; i++) moveEntityToSnap(s, units[i], ONES_ZONE);
    expect(s.deriveAnswer(s)).toEqual({ kind: "compose", tens: 3, ones: 4 });
  });

  it("a short composition derives the wrong value (does not equal target)", () => {
    const s = buildBaseTenScene(makeActivity(34), "concrete");
    const rods = rodSources(s);
    const units = unitSources(s);
    for (let i = 0; i < 3; i++) moveEntityToSnap(s, rods[i], TENS_ZONE);
    for (let i = 0; i < 3; i++) moveEntityToSnap(s, units[i], ONES_ZONE); // 33, not 34
    const a = s.deriveAnswer(s);
    expect(a).toEqual({ kind: "compose", tens: 3, ones: 3 });
    expect(a.kind === "compose" ? a.tens * 10 + a.ones : -1).not.toBe(34);
  });
});

describe("regroupOnesZone (group-of-ten collapse)", () => {
  it("does nothing while the ones zone has fewer than 10 units", () => {
    const s = buildBaseTenScene(makeActivity(40), "concrete");
    const units = unitSources(s);
    for (let i = 0; i < 9; i++) moveEntityToSnap(s, units[i], ONES_ZONE);
    expect(regroupOnesZone(s)).toBe(false);
    expect(s.deriveAnswer(s)).toEqual({ kind: "compose", tens: 0, ones: 9 });
  });

  it("collapses 10 units in the ones zone into 1 rod relocated to the tens zone, conserving value", () => {
    const s = buildBaseTenScene(makeActivity(10), "concrete");
    const units = unitSources(s);
    // Drop all 10 units into the ones zone.
    for (let i = 0; i < 10; i++) moveEntityToSnap(s, units[i], ONES_ZONE);

    // Before regroup the raw count is 10 ones; value = 0*10 + 10 = 10.
    const regrouped = regroupOnesZone(s);
    expect(regrouped).toBe(true);

    // After regroup: ones zone empty of units, one rod in the tens zone.
    const tens = zone(s, TENS_ZONE);
    const ones = zone(s, ONES_ZONE);
    expect(ones.occupants.length).toBe(0);
    expect(tens.occupants.length).toBe(1);
    expect(s.entities.get(tens.occupants[0])!.kind).toBe("rod");

    // The 10 source unit entities are gone (consumed by the collapse).
    expect([...s.entities.values()].filter((e: Entity) => e.kind === "unit").length).toBe(0);

    // deriveAnswer reports the carried value: 1 ten, 0 ones === 10 (value conserved).
    expect(s.deriveAnswer(s)).toEqual({ kind: "compose", tens: 1, ones: 0 });
  });

  it("conserves value when tens already exist (2 tens + carried ten = 30)", () => {
    const s = buildBaseTenScene(makeActivity(30), "concrete");
    const rods = rodSources(s);
    const units = unitSources(s);
    moveEntityToSnap(s, rods[0], TENS_ZONE);
    moveEntityToSnap(s, rods[1], TENS_ZONE); // 2 tens = 20
    for (let i = 0; i < 10; i++) moveEntityToSnap(s, units[i], ONES_ZONE); // + 10 ones

    regroupOnesZone(s);
    // 2 placed rods + 1 carried rod = 3 tens, 0 ones = 30. Value conserved (20 + 10).
    expect(s.deriveAnswer(s)).toEqual({ kind: "compose", tens: 3, ones: 0 });
  });

  it("deriveAnswer auto-regroups a full ones zone even if regroup was not called explicitly", () => {
    const s = buildBaseTenScene(makeActivity(10), "concrete");
    const units = unitSources(s);
    for (let i = 0; i < 10; i++) moveEntityToSnap(s, units[i], ONES_ZONE);
    // No explicit regroupOnesZone — deriveAnswer must still carry.
    expect(s.deriveAnswer(s)).toEqual({ kind: "compose", tens: 1, ones: 0 });
  });
});
