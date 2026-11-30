/**
 * Copy, skins and boards of Banana Grove's counting kinds on the number line (Start Here, Vine Climb
 * by Tens, Coconut Countdown). Over every shipped item: the ask and the praise state the item's own
 * numbers and match the board drawn, the ask never gives away a landing the child must find, the
 * praise names the count the child made, and each kind plays on its own board with Beaker.
 */
import { describe, it, expect } from "vitest";
import type { Activity } from "../core/types"; // the activity union
import { CONTENT } from "../content"; // every shipped item
import { pieceLabel, praiseFor, skinFor, storyFor } from "./story"; // story copy and skins
import { boardThemeFor, guideFor, numberLineTheme, regionByType } from "./guides"; // guides and boards

type Line = Extract<Activity, { type: "number_line_jump" }>; // the number-line items

/** The shipped items of one kind (by variant). */
function itemsOf(variant: string): Line[] {
  return CONTENT.filter((a): a is Line => a.type === "number_line_jump" && a.variant === variant); // that kind's items
}

/** The whole numbers a sentence says, in order. */
function numbersIn(text: string): number[] {
  return [...text.matchAll(/\d+/g)].map((m) => Number(m[0])); // every run of digits
}

/** Hurry words and timers the writing rules ban from every line a child hears. */
const HURRY = /\b(quick|quickly|hurry|fast|timer|seconds?|before time)\b/i;

/** The numbers counted from `from` to `to` by `by`, without the start. */
function stopsBetween(from: number, to: number, by: number): number[] {
  const dir = to >= from ? by : -by; // forward or back
  const out: number[] = []; // the numbers said
  for (let n = from + dir; dir > 0 ? n <= to : n >= to; n += dir) out.push(n); // each stop after the start
  return out; // hand back the stops
}

describe("the counting kinds' place, guide and board", () => { // guides, boards and places
  // each kind is Beaker's, in Banana Grove, on its own board
  it("all three are Beaker's, in Banana Grove, each on its own board", () => {
    const boards: Record<string, string> = { count_on_from: "stones", decades: "vines", count_back: "palm" }; // the board per kind
    for (const [variant, board] of Object.entries(boards)) { // each kind and its board
      for (const a of itemsOf(variant)) { // each shipped item of the kind
        expect(regionByType(a), a.id).toBe("number_meadow"); // Banana Grove
        expect(guideFor(a), a.id).toBe("beaker"); // Beaker hosts it
        expect(numberLineTheme(a), a.id).toBe(board); // its own board
        expect(boardThemeFor(a)).toBe(board); // the Stage draws the same
        expect(skinFor(a, "marker"), a.id).toBe(board === "vines" ? "beakerhang" : "beaker"); // Beaker hangs on the vine, hops elsewhere
        expect(skinFor(a, "marker", "pictorial")).toBe("pin"); // a plain marker when drawn
      }
    }
    expect(pieceLabel("marker", "marker", "beaker")).toBe("Beaker the monkey"); // the screen reader's name
  });
});

describe("Start Here (count_on_from)", () => { // Start Here copy
  // the ask names the start and the hops, never the landing
  it("states the start stone and the hops, never the landing, at both tiers", () => {
    for (const a of itemsOf("count_on_from")) { // each item
      const hops = a.target - a.start; // how many stones on
      const concrete = storyFor(a, "concrete").ask; // Beaker's ask
      expect(numbersIn(concrete), a.id).toEqual([a.start, hops, a.start]); // the start, the hops, and counting on from the start
      expect(concrete).toMatch(/stone/); // names the stepping stones on the board
      const pictorial = storyFor(a, "pictorial").ask; // the ask over the plain line
      expect(numbersIn(pictorial), a.id).toEqual([a.start, hops]); // the start and the hops
      expect(pictorial).not.toMatch(/stone/); // the plain line has no stones
      for (const ask of [concrete, pictorial]) expect(ask).not.toMatch(HURRY); // no hurry words
    }
  });

  // praise names the count made and the landing
  it("praise names the count the child made and the landing", () => {
    const a = itemsOf("count_on_from").find((x) => x.id === "number_line_jump:count_on_from-7-10")!; // 7, three on
    expect(praiseFor(a, true)).toBe("Wow! You counted on from 7: 8, 9, 10. I landed on stone 10!"); // Beaker's cheer, the process, the landing
    expect(praiseFor(a, false, "pictorial")).toBe("You kept trying! You counted on from 7: 8, 9, 10!"); // the plain line
    for (const x of itemsOf("count_on_from")) expect(numbersIn(praiseFor(x, true))).toEqual([x.start, ...stopsBetween(x.start, x.target, 1), x.target]); // every number counted
  });
});

describe("Vine Climb by Tens (decades)", () => { // Vine Climb copy
  // the ask names the knots, not the landing
  it("a climb from the ground names its knot; a climb from part way up names the start and the knots, not the landing", () => {
    for (const a of itemsOf("decades")) { // each item
      const concrete = storyFor(a, "concrete").ask; // Beaker's ask
      const pictorial = storyFor(a, "pictorial").ask; // the ask over the plain line
      const knots = (a.target - a.start) / 10; // knots to climb
      if (a.start === 0) { // a climb from the ground
        expect(numbersIn(concrete), a.id).toEqual([10, a.target]); // a knot every 10, and the knot to reach
        expect(numbersIn(pictorial), a.id).toEqual([a.target]); // the knot to reach
      } else { // a climb from part way up
        expect(numbersIn(concrete), a.id).toEqual([a.start, knots]); // the start knot and how many more
        expect(numbersIn(pictorial), a.id).toEqual([a.start, knots]); // the same on the plain line
      }
      expect(concrete).toMatch(/knot/); // names the vine's knots
      expect(`${concrete} ${pictorial}`).toMatch(/ten/); // counting by tens
      expect(`${concrete} ${pictorial}`).not.toMatch(HURRY); // no hurry words
    }
  });

  // praise counts the tens
  it("praise counts the tens", () => {
    const ground = itemsOf("decades").find((x) => x.id === "number_line_jump:decades-0-40")!; // the ground to 40
    expect(praiseFor(ground, true)).toBe("Wow! You counted by tens: 10, 20, 30, 40!"); // from the ground
    const part = itemsOf("decades").find((x) => x.id === "number_line_jump:decades-30-50")!; // 30 to 50
    expect(praiseFor(part, false)).toBe("You kept trying! You counted on by tens from 30: 40, 50!"); // from part way up, a miss
    expect(praiseFor(part, true, "pictorial")).toBe("Wow! You counted on by tens from 30: 40, 50!"); // the plain line
  });
});

describe("Coconut Countdown (count_back)", () => { // Coconut Countdown copy
  // the ask names the coconuts and the drop, never the landing
  it("states the coconuts on the palm and how many drop, never the landing, at both tiers", () => {
    for (const a of itemsOf("count_back")) { // each item
      const drop = a.start - a.target; // how many coconuts drop
      const concrete = storyFor(a, "concrete").ask; // Beaker's ask
      expect(numbersIn(concrete), a.id).toEqual([a.start, drop]); // the coconuts up, the ones that drop
      expect(concrete).toMatch(/coconut/); // names the palm's coconuts
      expect(concrete).toMatch(drop === 1 ? /1 drops down/ : new RegExp(`${drop} drop down`)); // the right verb for one or more
      const pictorial = storyFor(a, "pictorial").ask; // the plain line
      expect(numbersIn(pictorial), a.id).toEqual([a.start, drop]); // the start and the count back
      expect(pictorial).toMatch(/back/); // counting back
      for (const ask of [concrete, pictorial]) expect(ask).not.toMatch(HURRY); // no hurry words
    }
  });

  // praise counts back and names the coconuts left
  it("praise counts back and says how many coconuts are still up", () => {
    const a = itemsOf("count_back").find((x) => x.id === "number_line_jump:count_back-15-12")!; // 15, three back
    expect(praiseFor(a, true)).toBe("Wow! You counted back from 15: 14, 13, 12. 12 coconuts are still up!"); // concrete praise
    expect(praiseFor(a, true, "pictorial")).toBe("Wow! You counted back from 15: 14, 13, 12!"); // pictorial praise
    expect(praiseFor(a, true, "abstract")).toBe("Wow! You found the missing number: 15 − 3 = 12!"); // the sentence on the pad
  });
});
