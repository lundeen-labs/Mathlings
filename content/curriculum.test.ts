/**
 * The curriculum invariants that need the skill graph or the places (`docs/curriculum/architecture.md`
 * §5.1; contract `docs/curriculum/delivery/wave-0-1a.md` §3 F0.6). The per-item rules run in
 * `validateContent` at import; these need data `content/` cannot import without a cycle.
 *   1 variety     every skill has at least 2 kinds, every live place at least 3 (ratchet: VARIETY_PENDING)
 *   2 tiers       every kind is played at 2 CPA tiers or more that the child can reach, or says why not
 *   3 grading     player/kernel.equivalence.test.ts
 *   7 standards   every item's skills are engine skills (the codes themselves: mastery/dag.test.ts)
 *   8 item floor  every shipped kind has ITEM_FLOOR items, or a lower floor with its reason
 * Pending kinds (declared, not built: no items) are skipped by every invariant.
 */

import { describe, it, expect } from "vitest";
import { CPA_FALLBACK_MISSES } from "../core/constants";
import { ALL_KINDS, clampTier, kindKey, tiersFor, type KindKey } from "../core/kind";
import type { Activity, CpaLevel } from "../core/types";
import { SKILL_DAG } from "../mastery/dag";
import { effectiveLevel } from "../player/cpa";
import { LANDS, livePlaces } from "../story/lands";
import { CONTENT } from "./index";
import { ITEM_FLOOR, KIND_META, MIN_KINDS_PER_PLACE, MIN_KINDS_PER_SKILL, VARIETY_PENDING } from "./kinds";

const itemsOf = (kind: KindKey): Activity[] => CONTENT.filter((item) => kindKey(item) === kind);
const SHIPPED = ALL_KINDS.filter((kind) => !KIND_META[kind].pending);
const LIVE_PLACES = LANDS.filter((land) => land.status === "open").flatMap(livePlaces);

/** The distinct kinds over a set of items. */
const kindsOver = (items: readonly Activity[]): Set<KindKey> => new Set(items.map((item) => kindKey(item)));

describe("invariant 1: variety", () => {
  const skillKinds = (skill: string) => kindsOver(CONTENT.filter((item) => item.skills.includes(skill)));
  const placeKinds = (skills: readonly string[]) => kindsOver(CONTENT.filter((item) => item.skills.some((s) => skills.includes(s))));
  const violators = [
    ...Object.keys(SKILL_DAG).filter((skill) => skillKinds(skill).size < MIN_KINDS_PER_SKILL),
    ...LIVE_PLACES.filter((place) => placeKinds(place.skills).size < MIN_KINDS_PER_PLACE).map((place) => place.id),
  ];

  it("lists every skill and live place short of kinds in VARIETY_PENDING: no new violator", () => {
    // While the Wave 1a packages land an entry may outlive its fix; INT makes the list exact.
    const unlisted = violators.filter((id) => VARIETY_PENDING[id] === undefined);
    expect(unlisted).toEqual([]);
  });

  it("gives every pending entry a wave and a reason, and names a real skill or live place", () => {
    const ids = new Set([...Object.keys(SKILL_DAG), ...LIVE_PLACES.map((p) => p.id)]);
    for (const [id, entry] of Object.entries(VARIETY_PENDING)) {
      expect(ids.has(id), id).toBe(true);
      expect(["1a", "1b", "2", "3", "4", "5"], id).toContain(entry.wave);
      expect(entry.reason.trim().length, id).toBeGreaterThan(10);
    }
  });

  it("holds the skills and places that already meet it (they never fall back)", () => {
    // The skills whose kinds shipped before Wave 1a: counting, how many and adding within 20; and the two first places.
    for (const skill of ["number_sense.count", "number_sense.cardinality", "fluency.add_within_20"]) {
      expect(skillKinds(skill).size, skill).toBeGreaterThanOrEqual(MIN_KINDS_PER_SKILL);
    }
    for (const id of ["number_meadow", "fact_forest"]) {
      const place = LIVE_PLACES.find((p) => p.id === id);
      expect(place && placeKinds(place.skills).size, id).toBeGreaterThanOrEqual(MIN_KINDS_PER_PLACE);
    }
  });
});

describe("invariant 2: tiers", () => {
  /**
   * The tiers an item is really drawn at: every level the CPA policy can ask for (its authored level,
   * one step more abstract on mastery, the fallbacks after misses, "show me" forcing concrete), each
   * clamped into the item's own tiers exactly as the player does.
   */
  function reachable(item: Activity): Set<CpaLevel> {
    const levels = new Set<CpaLevel>();
    for (const skillMastery of [undefined, 0.99]) {
      for (const missCount of [0, CPA_FALLBACK_MISSES, 2 * CPA_FALLBACK_MISSES]) {
        for (const forcedConcrete of [false, true]) levels.add(clampTier(item, effectiveLevel({ authored: item.cpa, skillMastery, missCount, forcedConcrete })));
      }
    }
    return levels;
  }

  it("authors every item at a tier its kind can draw", () => {
    const off = CONTENT.filter((item) => !tiersFor(item).includes(item.cpa)).map((item) => `${item.id} at ${item.cpa}`);
    expect(off).toEqual([]);
  });

  it("lets the child reach at least two tiers of every shipped kind, or says why the kind has one", () => {
    for (const kind of SHIPPED) {
      const tiers = new Set(itemsOf(kind).flatMap((item) => [...reachable(item)]));
      const reason = KIND_META[kind].concreteOnly;
      if (tiers.size < 2) expect(reason?.trim().length ?? 0, `${kind} reaches only ${[...tiers]}`).toBeGreaterThan(10);
      else expect(reason, `${kind} reaches ${[...tiers]}: its concreteOnly reason is stale`).toBeUndefined();
    }
  });

  it("marks Bigger Bunch as the one-tier kind (Counters has no tier but the bananas)", () => {
    expect(KIND_META["compare_quantity:default"].concreteOnly).toBeDefined();
    expect(SHIPPED.filter((kind) => KIND_META[kind].concreteOnly !== undefined)).toEqual(["compare_quantity:default"]);
  });
});

describe("invariant 7: every item's skills are engine skills", () => {
  it("tags every item only with skills in SKILL_DAG", () => {
    const stray = CONTENT.flatMap((item) => item.skills.filter((s) => SKILL_DAG[s] === undefined).map((s) => `${item.id}: ${s}`));
    expect(stray).toEqual([]);
  });

  it("homes every item's first skill in a live place, so the map can serve it", () => {
    const homed = new Set(LIVE_PLACES.flatMap((p) => p.skills));
    const unhomed = CONTENT.filter((item) => !homed.has(item.skills[0])).map((item) => item.id);
    expect(unhomed).toEqual([]);
  });
});

describe("invariant 8: item floor", () => {
  it(`gives every shipped kind ${ITEM_FLOOR} items, or the lower floor its metadata gives with a reason`, () => {
    for (const kind of SHIPPED) {
      const floor = KIND_META[kind].minItems;
      expect(itemsOf(kind).length, kind).toBeGreaterThanOrEqual(floor?.count ?? ITEM_FLOOR);
      if (floor) {
        expect(floor.count, `${kind}: an override is only for a floor below ${ITEM_FLOOR}`).toBeLessThan(ITEM_FLOOR);
        expect(floor.reason.trim().length, kind).toBeGreaterThan(10);
      }
    }
  });

  it("lowers the floor only for the three legacy kinds whose counts are fixed by their design", () => {
    const overrides = Object.fromEntries(ALL_KINDS.filter((k) => KIND_META[k].minItems).map((k) => [k, KIND_META[k].minItems?.count]));
    expect(overrides).toEqual({ "ten_frame_build:default": 20, "ten_frame_build:chain": 8, "make_ten:default": 9 });
  });
});
