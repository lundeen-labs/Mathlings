/**
 * The curriculum invariants that need the skill graph or the places (`docs/curriculum/architecture.md`
 * §5.1; contract `docs/curriculum/delivery/wave-0-1a.md` §3 F0.6). The per-item rules run in
 * `validateContent` at import; these need data `content/` cannot import without a cycle.
 *   1 variety     every skill has at least 2 kinds, every live place at least 3 (ratchet: VARIETY_PENDING, in
 *                 no-new-violator mode while Wave 1b's packages land; exact again at INT-2)
 *   2 tiers       every kind is played at 2 CPA tiers or more that the child can reach, or says why not
 *   3 grading     player/kernel.equivalence.test.ts
 *   7 standards   every item's skills are engine skills (the codes themselves: mastery/dag.test.ts)
 *   8 item floor  every shipped kind has ITEM_FLOOR items, or a lower floor with its reason
 * Pending kinds (declared, not built: no items) are skipped by every invariant; while Wave 1b's packages
 * land, only Wave 1b's eight may be pending (no-new-violator form; INT-2 makes it "none pending" again).
 * Wave 1b's cross-item content rules (shares and orders over a kind's items) are in `content/wave1b.test.ts`.
 */

import { describe, it, expect } from "vitest";
import { CPA_FALLBACK_MISSES } from "../core/constants";
import { ALL_KINDS, clampTier, kindKey, tiersFor, type KindKey } from "../core/kind";
import type { Activity, CpaLevel } from "../core/types";
import { SKILL_DAG } from "../mastery/dag";
import { MASTERY_OWN_ITEMS, skillLadders, skillsShownBy } from "../mastery/evidence";
import { regionOf } from "../game/guides"; // where an item is played: its first skill's home
import { effectiveLevel } from "../player/cpa";
import { REGIONS } from "../rewards/catalog"; // each skill's home place
import { LANDS, livePlaces } from "../story/lands";
import { CONTENT } from "./index";
import { ITEM_FLOOR, KIND_META, mastersSkill, MIN_KINDS_PER_PLACE, MIN_KINDS_PER_SKILL, ONE_MASTERING_KIND, PRODUCIBLE_TAGS, VARIETY_PENDING } from "./kinds";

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

  /**
   * No-new-violator mode for Wave 1b's package phase (contract wave-1b.md §2.3 item 5): a package may not
   * edit this file or content/kinds.ts, and Hop Off the Log gives adding to and taking from its second kind
   * on its own branch, so that one entry may go stale there. INT-2 makes the ratchet exact again, at:
   *   VARIETY_PENDING    = subitize, compare_numerals, within_5, unknown_position, count_on, doubles_near,
   *                        attributes, story_problems_10 (join_separate_10 cleared by Hop Off the Log)
   *   ONE_MASTERING_KIND = make_ten, compare, one_more_less, number_bonds_10 (unchanged)
   */
  const PREDICTED_TO_CLEAR: readonly string[] = ["operations.join_separate_10"];

  it("lists every skill and live place short of kinds in VARIETY_PENDING: no new violator, and no stale entry but the predicted one", () => {
    const unlisted = violators.filter((id) => VARIETY_PENDING[id] === undefined);
    expect(unlisted, "a violator VARIETY_PENDING does not list").toEqual([]);
    const fixed = Object.keys(VARIETY_PENDING).filter((id) => !violators.includes(id));
    expect(fixed.filter((id) => !PREDICTED_TO_CLEAR.includes(id)), "an entry that now meets the rule and was not predicted to: tell INT").toEqual([]);
    for (const id of PREDICTED_TO_CLEAR) expect(VARIETY_PENDING[id], id).toBeDefined(); // a prediction names a listed entry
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

describe("kinds that carry a skill homed in another live place (Wave 1b E16 d)", () => {
  it("are exactly the three of f95f5cd: no Wave 1b kind adds one", () => {
    // An item is played at its region (its first skill's home, game/guides.ts regionOf); a second skill homed
    // in another live place puts the item into that place's pool too, where it trains a skill its kind may not
    // master. The engine scout's E1 rule (new learning only from mastering kinds) is INT's tool if a place is
    // pulled off its goal; until then the list is exact, so a new cross-place tag is a decision, not an accident.
    const home = (skill: string) => REGIONS.find((r) => r.skills.includes(skill))?.id;
    const crossPlace = new Set(
      CONTENT.filter((item) => item.skills.some((s) => home(s) !== undefined && home(s) !== regionOf(item))).map((item) => kindKey(item)),
    );
    expect([...crossPlace].sort()).toEqual(["compare_quantity:numerals", "make_ten:hidden", "number_line_jump:count_back"]);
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

describe("pending kinds (no-new-violator form while Wave 1b's packages land)", () => {
  /**
   * Wave 1b's eight kinds, declared by F3 (contract wave-1b.md E2). Each package clears its own kinds'
   * pending flags as they ship, so this is a ratchet, not an exact list (§2.3 item 6): INT-2 restores
   * "no kind is pending" here once all eight have shipped.
   */
  const WAVE_1B: readonly KindKey[] = [
    "ten_frame_build:separate",
    "ten_frame_build:double",
    "ten_frame_build:story",
    "number_line_jump:count_on",
    "base_ten_compose:another_way",
    "balance_equation:true_false",
    "balance_equation:heavier",
    "compare_quantity:spots",
  ];

  it("leaves pending only Wave 1b kinds, each with no items and no producible tags", () => {
    for (const kind of ALL_KINDS.filter((k) => KIND_META[k].pending)) {
      expect(WAVE_1B, kind).toContain(kind);
      expect(itemsOf(kind), kind).toHaveLength(0);
      expect(PRODUCIBLE_TAGS[kind], kind).toEqual([]);
    }
  });

  it("ships every kind that is not pending: each has items, Wave 1a's 22 among them", () => {
    for (const kind of SHIPPED) expect(itemsOf(kind).length, kind).toBeGreaterThan(0);
    expect(ALL_KINDS.filter((kind) => !WAVE_1B.includes(kind)).every((kind) => SHIPPED.includes(kind))).toBe(true);
    expect(ALL_KINDS).toHaveLength(30);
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
