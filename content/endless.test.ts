import { describe, it, expect } from "vitest";
import { ENDLESS_SLOTS, SLOTS_BY_REGION, generateEndlessActivity, slotForItem } from "./endless";
import { CONTENT, assertHintCoverage } from "./index";
import { activitySchema, assertNoTimer } from "./schema";
import { kindKey, type Attempt } from "../core/types";
import { guideFor, regionByType, regionOf, type JungleRegionId } from "../game/guides";
import { FIRST_TRY_CHEER, praiseFor, storyFor } from "../game/story";
import { hintsFor } from "./hintLibrary";
import { buildTenFrameScene } from "../scenes/tenFrameScene";
import { buildMakeTenScene } from "../scenes/makeTenScene";
import { buildNumberLineScene } from "../scenes/numberLineScene";
import { buildBaseTenScene } from "../scenes/baseTenScene";
import { buildBalanceScene } from "../scenes/balanceScene";
import { isSpatialActivity } from "../manipulatives/abstractSentence";
import { computeLadderState, MAX_ENDLESS_TIER } from "../mastery/ladder";
import { REGIONS } from "../rewards/catalog";

function lcg(seed = 13) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

describe("content/endless (all 23 kinds across 5 jungle regions)", () => {
  it("covers every single activity kind present in static CONTENT", () => {
    const contentKinds = new Set(CONTENT.map((item) => kindKey(item)));
    const endlessKinds = new Set(ENDLESS_SLOTS.map((slot) => slot.kind));
    for (const k of contentKinds) {
      expect(endlessKinds.has(k), `missing endless slot for kind ${k}`).toBe(true);
    }
    expect(endlessKinds.size).toBe(23);
  });

  it("generates schema-valid, non-timed, region-matched items with physical limits respected across all tiers", () => {
    const rand = lcg(42);
    for (const slot of ENDLESS_SLOTS) {
      for (let tier = 1; tier <= MAX_ENDLESS_TIER; tier++) {
        for (let sample = 0; sample < 6; sample++) {
          const item = slot.build(tier, rand);
          assertNoTimer(item, item.id);
          activitySchema.parse(item);
          expect(regionOf(item), item.id).toBe(slot.regionId);
          expect(regionByType(item), item.id).toBe(slot.regionId);
          expect(FIRST_TRY_CHEER[regionOf(item)]).toBeDefined();
          expect(guideFor(item)).toBeDefined();
          expect(slotForItem(item)?.regionId).toBe(slot.regionId);

          // Copy, hints, praise must never crash.
          const story = storyFor(item, item.cpa);
          expect(story.ask.length).toBeGreaterThan(0);
          expect(praiseFor(item, true, item.cpa).length).toBeGreaterThan(0);
          assertHintCoverage(hintsFor(item), item.id);

          // Physical board ceilings
          if (item.type === "base_ten_compose" && item.loose) {
            expect(item.value).toBeGreaterThanOrEqual(11);
            expect(item.value).toBeLessThanOrEqual(49);
          }
          if (item.type === "balance_equation") {
            const val = (e: typeof item.left) => (typeof e === "number" ? e : e.op === "+" ? e.left + e.right : e.left - e.right);
            expect(val(item.left)).toBeLessThanOrEqual(10);
            expect(val(item.right)).toBeLessThanOrEqual(10);
            expect(val(item.left)).toBe(val(item.right));
          }
          if (item.type === "fact_recall") {
            const [a, op, b] = item.fact;
            const res = op === "+" ? a + b : a - b;
            expect(res).toBeGreaterThanOrEqual(0);
            expect(res).toBeLessThanOrEqual(99);
            if (item.variant === "within_5") {
              expect(a).toBeGreaterThanOrEqual(0);
              expect(a).toBeLessThanOrEqual(5);
              expect(b).toBeGreaterThanOrEqual(0);
              expect(b).toBeLessThanOrEqual(5);
              expect(res).toBeLessThanOrEqual(5);
            }
          }

          // Scene builders must construct concrete & pictorial boards cleanly without throwing.
          if (isSpatialActivity(item) && item.cpa !== "abstract") {
            expect(() => {
              switch (item.type) {
                case "ten_frame_build":
                  return buildTenFrameScene(item, item.cpa);
                case "make_ten":
                  return buildMakeTenScene(item, item.cpa);
                case "number_line_jump":
                  return buildNumberLineScene(item, item.cpa);
                case "base_ten_compose":
                  return buildBaseTenScene(item, item.cpa);
                case "balance_equation":
                  return buildBalanceScene(item, item.cpa);
              }
            }).not.toThrow();
          }
        }
      }
    }
  });

  it("rotates across all regional slots and escalates difficulty during a 120-step simulated endless run", () => {
    const rand = lcg(99);
    for (const region of REGIONS) {
      const regionId = region.id as JungleRegionId;
      const attempts: Attempt[] = [];
      const seenSlots = new Set<string>();
      const mastery = Object.fromEntries(region.skills.map((s) => [s, { pKnown: 0.98 }]));

      for (let step = 0; step < 60; step++) {
        const ladder = computeLadderState(regionId, region.skills, attempts, mastery);
        const item = generateEndlessActivity(ladder, undefined, rand);
        expect(item, `step ${step} in ${regionId}`).not.toBeNull();
        const slot = item!.id.split(":")[1];
        seenSlots.add(slot);
        attempts.push({
          activityId: item!.id,
          skills: item!.skills,
          correct: step % 10 !== 7, // 90% accuracy -> tier climbs cleanly
          predicted: 0.85,
          ts: step + 1,
        });
      }

      const expectedSlots = SLOTS_BY_REGION[regionId].length;
      expect(seenSlots.size).toBe(expectedSlots);
      const endLadder = computeLadderState(regionId, region.skills, attempts, mastery);
      expect(endLadder.level).toBeGreaterThanOrEqual(11);
      expect(endLadder.baseTier).toBeGreaterThanOrEqual(7);
    }
  });

  it("never emits + 0 or - 0 steps in two-digit hints for round tens or single-digit operands", () => {
    const cases: readonly [number, "+" | "-", number][] = [
      [30, "+", 20],
      [45, "-", 20],
      [24, "-", 7],
      [18, "+", 5],
    ];
    for (const fact of cases) {
      const h = hintsFor({
        id: `test:fact:${fact.join("")}`,
        type: "fact_recall",
        fact,
        skills: ["fluency.add_within_20"],
        cpa: "abstract",
        promptAudio: "test",
      });
      for (const rung of [h.nudge, h.strategy, h.narrowed, h.worked]) {
        const text = `${rung.speech} ${rung.caption} ${(rung.workedExample?.steps ?? []).join(" ")}`;
        expect(text).not.toMatch(/(\+\s*0\b|−\s*0\b|\badd 0\b|\btake 0\b|take away 0\b)/i);
      }
    }
  });
});
