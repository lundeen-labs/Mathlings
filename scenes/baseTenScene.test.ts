import { describe, it, expect } from "vitest";
import {
  buildBaseTenScene,
  regroupOnesZone,
  settleBreakZone,
  unitHomes,
  BREAK_ZONE,
  TENS_ZONE,
  ONES_ZONE,
  TENS_CAPACITY,
  solveTo,
} from "./baseTenScene";
import { moveEntityToSnap, tapEntity, type Scene, type Entity } from "../interaction/scene";
import type { Activity, ActivityOf } from "../core/types";
import { gradeAnswer } from "../player/kernel";
import { ROD_W } from "../manipulatives/baseTenLayout";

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

describe("breaking a ten into ten ones (the break zone over the Ones zone)", () => {
  it("a ten dropped on the empty Ones zone becomes ten ones resting there, value unchanged", () => {
    const s = buildBaseTenScene(makeActivity(29), "concrete");
    const rods = rodSources(s);
    moveEntityToSnap(s, rods[0], TENS_ZONE);
    moveEntityToSnap(s, rods[1], TENS_ZONE);
    moveEntityToSnap(s, rods[2], BREAK_ZONE);
    // waiting in the break zone it still counts as a ten
    expect(s.deriveAnswer(s)).toEqual({ kind: "compose", tens: 3, ones: 0 });
    expect(settleBreakZone(s, "concrete")).toBe("broken");
    expect(s.entities.has(rods[2])).toBe(false);
    const ones = zone(s, ONES_ZONE).occupants.map((id) => s.entities.get(id)!);
    expect(ones).toHaveLength(10);
    expect(ones.every((e) => e.kind === "unit" && e.occupies === ONES_ZONE)).toBe(true);
    expect(zone(s, BREAK_ZONE).occupants).toEqual([]);
    // ten ones still read as a ten, so the answer is unchanged by the break
    expect(s.deriveAnswer(s)).toEqual({ kind: "compose", tens: 3, ones: 0 });
    // every broken one has its own free tray home (the spare row), none on a supplied one's home
    const homes = unitHomes();
    const origins = ones.map((e) => `${e.data?._originX},${e.data?._originY}`);
    expect(new Set(origins).size).toBe(10);
    expect(origins).toEqual(homes.slice(10, 20).map((h) => `${h.x},${h.y}`));
    // and a tap sends one home: 2 tens and 9 ones is 29
    tapEntity(s, ones[0].id);
    expect(s.entities.get(ones[0].id)!.pos).toEqual(homes[10]);
    expect(s.deriveAnswer(s)).toEqual({ kind: "compose", tens: 2, ones: 9 });
  });

  it("a ten dropped on a Ones zone that already has ones goes back to the Tens zone", () => {
    const s = buildBaseTenScene(makeActivity(14), "concrete");
    const rods = rodSources(s);
    moveEntityToSnap(s, unitSources(s)[0], ONES_ZONE);
    moveEntityToSnap(s, rods[0], BREAK_ZONE);
    expect(settleBreakZone(s, "concrete")).toBe("returned");
    expect(zone(s, TENS_ZONE).occupants).toEqual([rods[0]]);
    expect(s.deriveAnswer(s)).toEqual({ kind: "compose", tens: 1, ones: 1 });
  });

  it("the break zone is drawn as the Ones zone, takes only tens, and comes last in reading order", () => {
    const s = buildBaseTenScene(makeActivity(10), "pictorial");
    const brk = zone(s, BREAK_ZONE);
    expect(brk.accepts).toEqual(["rod"]);
    expect(brk.drawnAs).toBe(ONES_ZONE);
    expect(brk.pos).toEqual(zone(s, ONES_ZONE).pos);
    expect(s.snaps.at(-1)!.id).toBe(BREAK_ZONE);
    // tap-to-place still sends a ten to the Tens zone
    tapEntity(s, rodSources(s)[0]);
    expect(zone(s, TENS_ZONE).occupants).toHaveLength(1);
    // pictorial ones broken out of a ten are pictorial squares, like the tray's
    moveEntityToSnap(s, rodSources(s)[1], BREAK_ZONE);
    settleBreakZone(s, "pictorial");
    const one = s.entities.get(zone(s, ONES_ZONE).occupants[0])!;
    expect(one.shape).toEqual(s.entities.get(unitSources(s)[0])!.shape);
  });
});

describe("Bamboo Bundler's tray: loose ones only (supply)", () => {
  const bundle = (value: number, units: number): ActivityOf<"base_ten_compose"> => ({
    id: `base_ten_compose:bundle-${value}`,
    type: "base_ten_compose",
    variant: "bundle",
    value,
    supply: { rods: 0, units },
    skills: ["place_value.two_digit"],
    cpa: "concrete",
    promptAudio: "a",
  });

  it("holds exactly the supplied ones and no ten, with ten spare homes after them", () => {
    const s = buildBaseTenScene(bundle(23, 28), "concrete");
    expect(rodSources(s)).toEqual([]);
    expect(unitSources(s)).toHaveLength(28);
    const homes = unitHomes({ rods: 0, units: 28 });
    expect(homes).toHaveLength(38); // UNIT_HOMES = units + 10
    // the supplied ones sit on the first homes, in tab order
    const ones = unitSources(s).map((id) => s.entities.get(id)!);
    expect(ones.map((e) => e.pos)).toEqual(homes.slice(0, 28));
    expect(ones.map((e) => e.tabIndexOrder)).toEqual([...Array(28).keys()]);
    // with no row of tens above them, the ones start at the top of the tray
    expect(homes[0].y).toBeLessThan(unitHomes()[0].y);
    // and the standard tray is unchanged: twenty homes, nine tens
    expect(unitHomes()).toHaveLength(20);
    expect(rodSources(buildBaseTenScene(makeActivity(23), "concrete"))).toHaveLength(9);
  });

  it("ties every tenth one into a bundle in the Tens zone, so 23 ones read as 2 tens and 3 ones", () => {
    for (const tier of ["concrete", "pictorial"] as const) {
      const s = buildBaseTenScene(bundle(23, 28), tier);
      const ones = unitSources(s);
      for (let i = 0; i < 23; i++) {
        moveEntityToSnap(s, ones[i], ONES_ZONE);
        regroupOnesZone(s, tier);
      }
      expect(zone(s, TENS_ZONE).occupants).toHaveLength(2);
      expect(zone(s, ONES_ZONE).occupants).toHaveLength(3);
      const answer = s.deriveAnswer(s);
      expect(answer).toEqual({ kind: "compose", tens: 2, ones: 3 });
      expect(gradeAnswer(bundle(23, 28), answer).correct).toBe(true);
      // the tied bundle is the tier's ten: a tower when concrete, a thin stick when pictorial
      const ten = s.entities.get(zone(s, TENS_ZONE).occupants[0])!;
      const width = ten.shape.type === "rect" ? ten.shape.w : 0;
      if (tier === "pictorial") expect(width).toBeLessThan(ROD_W);
      else expect(width).toBe(ROD_W);
      expect(ten.a11yLabel).toBe("ten rod (ten ones joined)");
    }
  });

  it("unties a bundle dropped on the empty Ones zone into ten ones, each with a free home of its own", () => {
    const s = buildBaseTenScene(bundle(12, 17), "concrete");
    const ones = unitSources(s);
    for (let i = 0; i < 10; i++) {
      moveEntityToSnap(s, ones[i], ONES_ZONE);
      regroupOnesZone(s);
    }
    const ten = zone(s, TENS_ZONE).occupants[0];
    moveEntityToSnap(s, ten, BREAK_ZONE);
    expect(settleBreakZone(s, "concrete", { rods: 0, units: 17 })).toBe("broken");
    const loose = zone(s, ONES_ZONE).occupants.map((id) => s.entities.get(id)!);
    expect(loose).toHaveLength(10);
    // The ten tied ones left their homes empty; the untied ones take free homes, never one a tray one sits on.
    const homes = unitHomes({ rods: 0, units: 17 }).map((h) => `${h.x},${h.y}`);
    const inTray = unitSources(s)
      .map((id) => s.entities.get(id)!)
      .filter((e) => e.occupies === null)
      .map((e) => `${e.pos.x},${e.pos.y}`);
    const origins = loose.map((e) => `${e.data?._originX},${e.data?._originY}`);
    expect(new Set(origins).size).toBe(10);
    for (const o of origins) {
      expect(homes).toContain(o);
      expect(inTray).not.toContain(o);
    }
    expect(s.deriveAnswer(s)).toEqual({ kind: "compose", tens: 1, ones: 0 });
  });

  it("solveTo plays a bundle board the way a child does, one stick at a time", () => {
    const a = bundle(31, 37);
    const s = buildBaseTenScene(a, "pictorial");
    solveTo(s, a, 31);
    expect(s.deriveAnswer(s)).toEqual({ kind: "compose", tens: 3, ones: 1 });
  });
});
