/**
 * Bamboo Bundler's loose board (#52), over every shipped item and at both scene tiers: the tray
 * opens with loose sticks only (enough for the number, never all of it exactly), ten sticks in the
 * tie ring tie into one bundle on the rack, a bundle reads as a ten in deriveAnswer, ten or more
 * sticks left untied read as ones (so the grader asks for the bundle, `pv.ten-not-unit`), and a
 * bundle dropped on the loose pile comes untied there without changing the value.
 */

import { describe, it, expect } from "vitest"; // test runner functions
import type { Activity } from "../core/types"; // the activity type
import { CONTENT } from "../content"; // the shipped item list
import { gradeAnswer } from "../player/kernel"; // the grader
import { diagnose } from "../player/diagnose"; // the wrong-answer namer
import { composeParts } from "../core/answerKey"; // the tens and ones, defined once
import { moveEntityToSnap, tapEntity, type Scene } from "../interaction/scene"; // scene helpers: tap a piece, drop a piece on a zone, the scene type
import { resolveSnap } from "../interaction/snap"; // where a dropped piece would land
import { // board builder and zone names from the base-ten scene
  buildBaseTenScene, // builds the board for one item at one tier
  bundleShape, // the body a tied bundle is drawn with at a tier
  looseHomes, // the tray home spot for each loose stick
  looseSupply, // how many loose sticks a number gets
  regroupOnesZone, // ties ten ones in the ring into one bundle
  settleBreakZone, // untie a bundle dropped on the break zone
  BREAK_ZONE, // zone id where a dropped bundle comes untied
  LOOSE_ZONE, // zone id of the loose pile
  LOOSE_MAX_TENS, // most bundles the rack can hold
  ONES_ZONE, // zone id of the tie ring
  TENS_ZONE, // zone id of the bundle rack
} from "./baseTenScene"; // the base-ten scene module
import type { SceneTier } from "./tier"; // the scene tier type

type BaseTen = Extract<Activity, { type: "base_ten_compose" }>; // a base-ten item
const bundler = CONTENT.filter((a): a is BaseTen => a.type === "base_ten_compose" && a.variant === "bundle"); // Bamboo Bundler's items
const TIERS: SceneTier[] = ["concrete", "pictorial"]; // the two scene tiers

/** The pieces in a zone of the scene. */
function inZone(s: Scene, id: string): string[] {
  return s.snaps.find((sn) => sn.id === id)?.occupants ?? []; // the zone's occupant ids
}

/** The tray sticks not yet placed, in tray order. */
function freeSticks(s: Scene): string[] {
  return [...s.entities.values()].filter((e) => e.kind === "unit" && e.occupies === null).map((e) => e.id); // still in the tray
}

/** Tap `n` tray sticks into the tie ring, running the tie after each as the renderer does. */
function tapIntoRing(s: Scene, n: number, tier: SceneTier = "concrete") {
  for (let i = 0; i < n; i++) { // put n loose sticks into the ring by tapping
    tapEntity(s, freeSticks(s)[0]); // tap-to-place: the ring is the first open place
    regroupOnesZone(s, tier); // the tenth stick ties the ring into a bundle
  }
}

/** Put `n` tray sticks on the loose pile (an aimed key drop or a drag). */
function layOnPile(s: Scene, n: number) {
  for (let i = 0; i < n; i++) moveEntityToSnap(s, freeSticks(s)[0], LOOSE_ZONE); // straight onto the pile
}

describe("Bamboo Bundler's loose board", () => { // Bamboo Bundler loose board tests
  it("ships 30 items, 11 to 40, every one loose", () => { // ships 30 items from 11 to 40, all loose
    expect(bundler.length).toBe(30); // one per number
    expect(Math.min(...bundler.map((a) => a.value))).toBe(11); // teens first
    expect(Math.max(...bundler.map((a) => a.value))).toBe(40); // up to forty
    for (const a of bundler) expect(a.loose, a.id).toBe(true); // every ten has to be tied
  });

  // a fresh board has only loose sticks and empty zones
  it("opens with loose sticks only: no tens in the tray, more sticks than the number, empty zones", () => {
    for (const a of bundler) { // every Bundler item
      for (const tier of TIERS) { // both scene tiers
        const s = buildBaseTenScene(a, tier); // the board
        const pieces = [...s.entities.values()]; // everything on it
        expect(pieces.some((e) => e.kind === "rod"), `${a.id} ${tier}`).toBe(false); // no ready-made ten
        expect(pieces.length, a.id).toBe(looseSupply(a.value)); // the whole supply is sticks
        expect(pieces.length, a.id).toBeGreaterThan(a.value); // enough to build it, with sticks to spare
        expect(pieces.length % 10, a.id).toBe(0); // whole tens of sticks
        for (const id of [TENS_ZONE, ONES_ZONE, LOOSE_ZONE, BREAK_ZONE]) expect(inZone(s, id), `${a.id} ${id}`).toEqual([]); // nothing placed yet
        expect(s.deriveAnswer(s)).toEqual({ kind: "compose", tens: 0, ones: 0 }); // an untouched board reads zero
      }
    }
  });

  // the tenth stick in the ring ties a bundle
  it("the tenth stick in the tie ring ties one bundle on the rack, and the bundle reads as a ten", () => {
    for (const tier of TIERS) { // both scene tiers
      const s = buildBaseTenScene(bundler[0], tier); // 11
      tapIntoRing(s, 9, tier); // nine in the ring
      expect(inZone(s, ONES_ZONE).length).toBe(9); // not tied yet
      expect(s.deriveAnswer(s)).toEqual({ kind: "compose", tens: 0, ones: 9 }); // nine ones
      tapIntoRing(s, 1, tier); // the tenth
      expect(inZone(s, ONES_ZONE)).toEqual([]); // the ring is empty again
      expect(inZone(s, TENS_ZONE).length).toBe(1); // one bundle on the rack
      const bundle = s.entities.get(inZone(s, TENS_ZONE)[0])!; // the bundle
      expect(bundle.kind).toBe("rod"); // a ten
      expect(bundle.shape).toEqual(bundleShape(tier)); // drawn at the board's tier
      expect(bundle.a11yLabel).toBe("ten rod 1 (ten ones joined)"); // numbered for a screen reader
      expect(s.deriveAnswer(s)).toEqual({ kind: "compose", tens: 1, ones: 0 }); // the bundle is a ten
    }
  });

  // tying every ten grades correct, by tapping or by leaving ones on the pile
  it("tying every ten grades correct for each item, by tapping and by leaving the ones on the pile", () => {
    for (const a of bundler) { // every Bundler item
      const { tens, ones } = composeParts(a); // the answer key
      const tapped = buildBaseTenScene(a, "concrete"); // tap only
      tapIntoRing(tapped, a.value); // every stick into the ring, ten at a time tied
      expect(tapped.deriveAnswer(tapped), a.id).toEqual({ kind: "compose", tens, ones }); // the number's tens and ones
      expect(gradeAnswer(a, tapped.deriveAnswer(tapped)).correct, a.id).toBe(true); // correct
      const piled = buildBaseTenScene(a, "concrete"); // tie the tens, lay the ones loose
      tapIntoRing(piled, tens * 10); // the tens
      layOnPile(piled, ones); // the ones, untied on the pile
      expect(gradeAnswer(a, piled.deriveAnswer(piled)).correct, a.id).toBe(true); // also correct
    }
  });

  it("the right amount left untied is wrong, and diagnose names pv.ten-not-unit", () => { // ten untied sticks are wrong and diagnosed as ten-not-unit
    for (const a of bundler) { // every Bundler item
      const s = buildBaseTenScene(a, "concrete"); // the board
      layOnPile(s, a.value); // every stick loose: no ten tied
      const answer = s.deriveAnswer(s); // what Done reads
      expect(answer, a.id).toEqual({ kind: "compose", tens: 0, ones: a.value }); // all ones
      const graded = gradeAnswer(a, answer); // the grade
      expect(graded.correct, a.id).toBe(false); // ten singles must be tied
      expect(diagnose(a, answer), a.id).toBe("pv.ten-not-unit"); // the right amount, untied
    }
  });

  it("one ten tied too many is wrong", () => { // one ten tied too many is wrong
    const a = bundler.find((x) => x.value === 23)!; // 23
    const s = buildBaseTenScene(a, "concrete"); // the board
    tapIntoRing(s, 30); // three bundles: 30
    expect(s.deriveAnswer(s)).toEqual({ kind: "compose", tens: 3, ones: 0 }); // three tens
    expect(gradeAnswer(a, s.deriveAnswer(s)).correct).toBe(false); // not 23
  });

  // a bundle dropped on the pile comes untied with free tray homes
  it("a bundle dropped on the loose pile comes untied there: ten loose sticks, each with a free tray home", () => {
    for (const tier of TIERS) { // both scene tiers
      const a = bundler.find((x) => x.value === 23)!; // 23
      const s = buildBaseTenScene(a, tier); // the board
      tapIntoRing(s, 20, tier); // two bundles
      const bundle = inZone(s, TENS_ZONE)[1]; // the second bundle
      expect(resolveSnap(s, { ...s.entities.get(bundle)!, pos: s.snaps.find((sn) => sn.id === LOOSE_ZONE)!.pos }).snapId).toBe(BREAK_ZONE); // dropped on the pile it lands on the untie spot
      moveEntityToSnap(s, bundle, BREAK_ZONE); // drop it on the pile
      expect(settleBreakZone(s, tier)).toBe("broken"); // it comes untied
      expect(inZone(s, TENS_ZONE).length).toBe(1); // one bundle left
      expect(inZone(s, LOOSE_ZONE).length).toBe(10); // ten loose sticks on the pile
      expect(s.deriveAnswer(s)).toEqual({ kind: "compose", tens: 1, ones: 10 }); // the same 20, but ten untied ones
      const homes = new Set(looseHomes(looseSupply(a.value)).map((h) => `${h.x},${h.y}`)); // every tray home
      const used = [...s.entities.values()].filter((e) => e.kind === "unit").map((e) => `${e.data?._originX},${e.data?._originY}`); // each stick's home
      for (const h of used) expect(homes.has(h), h).toBe(true); // a real tray home
      expect(new Set(used).size).toBe(used.length); // never two sticks with one home
      tapEntity(s, inZone(s, LOOSE_ZONE)[0]); // a tap sends an untied stick home
      expect(inZone(s, LOOSE_ZONE).length).toBe(9); // it left the pile
    }
  });

  it("no zone's magnet reaches the tray, so a stick dropped back in the tray goes home", () => { // no zone magnet reaches the tray
    for (const a of bundler) { // every Bundler item
      const s = buildBaseTenScene(a, "concrete"); // the board
      for (const stick of [...s.entities.values()]) { // every stick on the board
        expect(resolveSnap(s, stick).snapId, `${a.id} ${stick.id}`).toBeNull(); // at its home, it is in no zone
      }
    }
  });

  it("the supply always fits the rack, and a number the rack cannot hold fails loudly", () => { // the supply fits the rack, and an unbuildable number throws
    for (const a of bundler) expect(looseSupply(a.value) / 10, a.id).toBeLessThanOrEqual(LOOSE_MAX_TENS); // every bundle fits
    expect(() => looseSupply(50)).toThrow(/builds 1 to 49/); // five bundles is the rack's limit
    expect(() => looseSupply(0)).toThrow(); // nothing to build
  });
});
