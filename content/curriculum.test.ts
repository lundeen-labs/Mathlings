/**
 * The curriculum invariants that need the skill graph or the places (`docs/curriculum/architecture.md`
 * §5.1; contract `docs/curriculum/delivery/wave-0-1a.md` §3 F0.6). The per-item rules run in
 * `validateContent` at import; these need data `content/` cannot import without a cycle.
 *   1 variety     every skill has at least 2 kinds, every live place at least 3 (exact ratchet: VARIETY_PENDING)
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
import { MASTERY_OWN_ITEMS, skillLadders, skillsShownBy } from "../mastery/evidence";
import { effectiveLevel } from "../player/cpa";
import { LANDS, livePlaces } from "../story/lands";
import { CONTENT } from "./index";
import { ITEM_FLOOR, KIND_META, mastersSkill, MIN_KINDS_PER_PLACE, MIN_KINDS_PER_SKILL, ONE_MASTERING_KIND, VARIETY_PENDING } from "./kinds";

const itemsOf = (kind: KindKey): Activity[] => CONTENT.filter((item) => kindKey(item) === kind);
const SHIPPED = ALL_KINDS.filter((kind) => !KIND_META[kind].pending);
const LIVE_PLACES = LANDS.filter((land) => land.status === "open").flatMap(livePlaces);

/** The distinct kinds over a set of items. */
const kindsOver = (items: readonly Activity[]): Set<KindKey> => new Set(items.map((item) => kindKey(item)));

describe("invariant 1: variety", () => {
  const skillKinds = (skill: string) => kindsOver(CONTENT.filter((item) => item.skills.includes(skill)));
  const masteringKinds = (skill: string) => kindsOver(CONTENT.filter((item) => mastersSkill(item, skill)));
  const placeKinds = (skills: readonly string[]) => kindsOver(CONTENT.filter((item) => item.skills.some((s) => skills.includes(s))));
  const violators = [
    ...Object.keys(SKILL_DAG).filter((skill) => skillKinds(skill).size < MIN_KINDS_PER_SKILL),
    ...LIVE_PLACES.filter((place) => placeKinds(place.skills).size < MIN_KINDS_PER_PLACE).map((place) => place.id),
  ];

  it("lists exactly the skills and live places short of kinds in VARIETY_PENDING: no new violator, no stale entry", () => {
    const unlisted = violators.filter((id) => VARIETY_PENDING[id] === undefined);
    expect(unlisted, "a violator VARIETY_PENDING does not list").toEqual([]);
    const fixed = Object.keys(VARIETY_PENDING).filter((id) => !violators.includes(id));
    expect(fixed, "an entry that now meets the rule: delete it").toEqual([]);
  });

  it("leaves only the nine skills whose second kind comes later (F2 of Wave 1b), and no place", () => {
    // Wave 1a's six, and the three skills Wave 1b adds to the graph (contract wave-1b.md §3.1 F2).
    expect(Object.keys(VARIETY_PENDING).sort()).toEqual(
      [
        "equality.unknown_position",
        "fluency.within_5",
        "number_sense.compare_numerals",
        "number_sense.subitize",
        "operations.join_separate_10",
        "operations.story_problems_10",
        "fluency.count_on",
        "fluency.doubles_near",
        "measurement.attributes",
      ].sort(),
    );
    for (const entry of Object.values(VARIETY_PENDING)) expect(["1b", "2", "3"]).toContain(entry.wave); // each one waits on a later wave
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
    // Every skill but the nine still waiting, and every live place: Wave 1a gave each a second or third kind.
    for (const skill of Object.keys(SKILL_DAG).filter((s) => VARIETY_PENDING[s] === undefined)) {
      expect(skillKinds(skill).size, skill).toBeGreaterThanOrEqual(MIN_KINDS_PER_SKILL);
    }
    expect(LIVE_PLACES.map((p) => p.id).sort()).toEqual(["balance_bay", "fact_forest", "hammock_hollow", "jaguar_rocks", "number_meadow", "place_valley"]);
    for (const place of LIVE_PLACES) expect(placeKinds(place.skills).size, place.id).toBeGreaterThanOrEqual(MIN_KINDS_PER_PLACE);
  });

  it("trains making ten with two kinds, through Under the Leaf's wholes of ten (a spill finds no complement); only Make Ten masters it", () => {
    expect([...skillKinds("fluency.make_ten")].sort()).toEqual(["make_ten:default", "make_ten:hidden"]);
    expect([...masteringKinds("fluency.make_ten")]).toEqual(["make_ten:default"]);
  });

  it("lists exactly the skills with one mastering kind in ONE_MASTERING_KIND, each with a later wave and a reason", () => {
    const withItems = Object.keys(SKILL_DAG).filter((skill) => CONTENT.some((item) => item.skills.includes(skill)));
    const short = withItems.filter((skill) => VARIETY_PENDING[skill] === undefined && masteringKinds(skill).size < MIN_KINDS_PER_SKILL);
    expect(Object.keys(ONE_MASTERING_KIND).sort()).toEqual(short.sort());
    expect(short.sort()).toEqual(["fluency.make_ten", "number_sense.compare", "number_sense.one_more_less", "operations.number_bonds_10"]);
    for (const [skill, entry] of Object.entries(ONE_MASTERING_KIND)) {
      expect(["1b", "2", "3", "4", "5"], skill).toContain(entry.wave);
      expect(entry.reason.trim().length, skill).toBeGreaterThan(10);
    }
  });
});

describe("which kinds can master a skill (wave review, 2026-11-04)", () => {
  it("gives every skill with items a kind of its own that can master it", () => {
    const skills = new Set(CONTENT.flatMap((item) => item.skills));
    for (const skill of skills) expect(CONTENT.some((item) => mastersSkill(item, skill)), skill).toBe(true);
  });

  it("never lets a supporting kind master alone: numerals for groups, counting back for number order, a spill or a leaf for making ten", () => {
    const of = (variant: string) => CONTENT.filter((item) => item.variant === variant);
    for (const item of of("numerals")) expect(mastersSkill(item, "number_sense.compare"), item.id).toBe(false);
    for (const item of of("count_back")) {
      expect(mastersSkill(item, "number_sense.count_sequence"), item.id).toBe(false);
      expect(mastersSkill(item, "number_sense.one_more_less"), item.id).toBe(false);
    }
    for (const item of [...of("hidden"), ...of("spill")]) expect(mastersSkill(item, "fluency.make_ten"), item.id).toBe(false);
    for (const item of of("count_on_from")) expect(mastersSkill(item, "number_sense.count_sequence"), item.id).toBe(true);
    // Fix-verify, 2026-11-05: a spill is one guess in two, so the bond is mastered by naming the hidden part.
    for (const item of of("spill")) expect(mastersSkill(item, "operations.number_bonds_10"), item.id).toBe(false);
    for (const item of of("hidden")) expect(mastersSkill(item, "operations.number_bonds_10"), item.id).toBe(true);
  });

  it("lets every skill show its range on its own kinds: two of their items, one in the hardest third", () => {
    // mastery/evidence.ts rangeShown asks MASTERY_OWN_ITEMS answers on a mastering kind, the hardest-third
    // one among them; a skill whose hardest third held only supporting kinds could never be mastered.
    const ladders = skillLadders(CONTENT);
    const byId = new Map(CONTENT.map((item) => [item.id, item] as const));
    const masters = (skill: string, id: string) => mastersSkill(byId.get(id)!, skill);
    for (const skill of new Set(CONTENT.flatMap((item) => item.skills))) {
      const own = CONTENT.filter((item) => mastersSkill(item, skill));
      expect(own.length, skill).toBeGreaterThanOrEqual(MASTERY_OWN_ITEMS);
      expect(skillsShownBy(own, ladders, masters).has(skill), skill).toBe(true);
    }
  });

  it("gives every supportOnly entry a reason and a skill the kind's items really train", () => {
    for (const kind of ALL_KINDS) {
      for (const [skill, reason] of Object.entries(KIND_META[kind].supportOnly ?? {})) {
        expect(reason?.trim().length ?? 0, `${kind} ${skill}`).toBeGreaterThan(10);
        expect(CONTENT.some((item) => kindKey(item) === kind && item.skills.includes(skill)), `${kind} ${skill}`).toBe(true);
      }
    }
  });
});

describe("no pending kinds", () => {
  it("ships every kind Wave 1a declared: none is still pending", () => {
    expect(ALL_KINDS.filter((kind) => KIND_META[kind].pending)).toEqual([]);
    expect(SHIPPED).toEqual(ALL_KINDS);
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
