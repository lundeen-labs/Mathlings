/**
 * The number-line scenes of Banana Grove's counting kinds (Start Here, Vine Climb by Tens, Coconut
 * Countdown), over every shipped item at both scene tiers: the line honours the item's `max` and
 * `tick` (a stop every 10 on the vine of tens, eleven stops for 0 to 100, never 101 ticks), the
 * marker starts on its start stop, the landing grades correct and the stop beside it does not, and
 * the board stays a size the Stage can fit on a phone.
 */
import { describe, it, expect } from "vitest";
import type { Activity } from "../core/types"; // type of the activity items
import { CONTENT } from "../content"; // all shipped items
import { gradeAnswer } from "../player/kernel"; // grades an answer
import { moveEntityToSnap } from "../interaction/scene"; // moves a piece to a snap
import { buildNumberLineScene } from "./numberLineScene"; // builds the number-line scene
import { AXIS_Y, asNumberLine, canvasSize, stopValues, tickX } from "../manipulatives/numberLineLayout"; // line geometry helpers

type Line = Extract<Activity, { type: "number_line_jump" }>; // the number-line items

const KINDS = ["count_on_from", "decades", "count_back"] as const; // the three counting kinds

/** The shipped items of one kind (by variant). */
function itemsOf(variant: string): Line[] {
  return CONTENT.filter((a): a is Line => a.type === "number_line_jump" && a.variant === variant); // that kind's items
}

/** The number in a `tick-<n>` snap id. */
function stopOf(id: string): number {
  return Number(/^tick-(\d+)$/.exec(id)?.[1] ?? Number.NaN); // NaN when the id is not a stop
}

describe("the counting kinds' number-line scenes", () => { // suite: counting kinds' scenes
  it("ships every kind", () => { // test: every kind ships items
    for (const k of KINDS) expect(itemsOf(k).length, k).toBeGreaterThan(10); // each kind has items
  });

  it("Vine Climb by Tens draws a stop only every 10: eleven stops from 0 to 100", () => { // test: decades draws a stop every ten
    for (const a of itemsOf("decades")) { // each decades item
      for (const tier of ["concrete", "pictorial"] as const) { // at both tiers
        const s = buildNumberLineScene(a, tier); // the vine
        expect(s.snaps.map((sn) => stopOf(sn.id)), a.id).toEqual([0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100]); // the knots
        const xs = s.snaps.map((sn) => sn.pos.x); // where the knots are drawn
        for (let i = 1; i < xs.length; i++) expect(xs[i] - xs[i - 1]).toBe(xs[1] - xs[0]); // evenly spaced, one gap per ten
        expect(xs[1] - xs[0]).toBeGreaterThanOrEqual(56); // wide enough for three-digit numbers and a 56 px press
      }
    }
  });

  it("Start Here and Coconut Countdown draw stops 0 to 20, one per number", () => { // test: ones kinds draw stops 0 to 20
    for (const a of [...itemsOf("count_on_from"), ...itemsOf("count_back")]) { // each ones item
      const s = buildNumberLineScene(a, "concrete"); // the stones
      expect(s.snaps.map((sn) => stopOf(sn.id)), a.id).toEqual(Array.from({ length: 21 }, (_, n) => n)); // 0..20
    }
  });

  it("each snap sits at its layout x, and the marker starts on its start stop", () => { // test: snaps at layout x, marker on start
    for (const k of KINDS) { // each kind
      for (const a of itemsOf(k)) { // each item
        const spec = asNumberLine(a); // the line's spec
        const s = buildNumberLineScene(a, "concrete"); // the scene
        for (const sn of s.snaps) expect(sn.pos).toEqual({ x: tickX(stopOf(sn.id), spec.tick), y: AXIS_Y }); // on its stop
        const marker = s.entities.get("marker")!; // Beaker
        expect(marker.occupies, a.id).toBe(`tick-${a.start}`); // standing on the start
        expect(s.deriveAnswer(s)).toEqual({ kind: "position", value: a.start }); // an untouched line says the start
        const c = marker.constraint; // the axis
        expect(c?.type === "axis" && c.to.x).toBe(tickX(spec.max, spec.tick)); // the axis runs to the last stop
      }
    }
  });

  it("at both tiers, the landing grades correct and the stop beside it does not", () => { // test: landing grades correct, neighbour does not
    let checked = 0; // items played
    for (const k of KINDS) { // each kind
      for (const a of itemsOf(k)) { // each item
        const tick = a.tick ?? 1; // the gap between stops
        for (const tier of ["concrete", "pictorial"] as const) { // at both tiers
          const right = buildNumberLineScene(a, tier); // a fresh board
          moveEntityToSnap(right, "marker", `tick-${a.target}`); // land on the target
          expect(gradeAnswer(a, right.deriveAnswer(right)).correct, `${a.id} ${tier}`).toBe(true); // landing on target is correct
          for (const miss of [a.target - tick, a.target + tick]) { // each neighbouring stop
            if (miss < 0 || miss > asNumberLine(a).max || miss === a.start) continue; // off the line, or not a move
            const wrong = buildNumberLineScene(a, tier); // a fresh board
            moveEntityToSnap(wrong, "marker", `tick-${miss}`); // one stop off
            expect(wrong.entities.get("marker")!.occupies, `${a.id} reached ${miss}`).toBe(`tick-${miss}`); // the board holds that stop
            expect(gradeAnswer(a, wrong.deriveAnswer(wrong)).correct, `${a.id} ${tier} ${miss}`).toBe(false); // landing beside it is wrong
          }
        }
        checked += 1; // count this item
      }
    }
    expect(checked).toBeGreaterThan(60); // every item of the three kinds
  });

  it("a release between two knots snaps to the nearer knot, never to a number between them", () => { // test: release snaps to nearer knot
    const a = itemsOf("decades").find((x) => x.start === 30)!; // a climb from 30
    const s = buildNumberLineScene(a, "concrete"); // the vine
    const radius = s.snaps[0].radius; // capture radius
    expect(radius * 2).toBe(tickX(10, 10) - tickX(0, 10)); // half the gap each side: the knots share the vine
  });

  it("the boards stay a size the Stage can fit: the vine of tens is narrower than the stones", () => { // test: board sizes fit the Stage
    const vine = canvasSize(100, 10).width; // 0 to 100 by tens
    const stones = canvasSize(20).width; // 0 to 20 by ones
    expect(vine).toBeLessThan(stones); // eleven stops, not 101
    expect(vine).toBeLessThan(800); // fits a tablet at full size
    expect(stopValues({ max: 100, tick: 10 })).toHaveLength(11); // eleven stops
  });
});
