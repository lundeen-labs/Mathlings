import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs"; // the source guard below reads the app's modules
import { join, resolve } from "node:path";
import { CONTENT } from "../content/index"; // every item: which skills have something to play
import { SKILL_DAG } from "../mastery/dag";
import { REGIONS } from "../rewards/catalog";
import { WORLD_LANDS } from "../world/graph"; // the World map's 14 lands, to match against the story's
import { LAND_ART, PLACE_ART } from "./artDirection"; // what the painters draw, kept out of the app
import { LANDS, livePlaces } from "./lands"; // the story's lands, and the filter that skips charted areas
import { PLACE_NOTES } from "./placeNotes"; // each place's need, catchphrase and fact source, kept out of the app
import { allStoryBeats, dueBeats, localDay, nextBeat, placeGoal, storyState } from "./progress"; // allStoryBeats: what the narration renders
import { CHARTED_SKILLS } from "./skills";
import { BANNED_CHILD_WORDS, TERMS } from "./terms"; // the banned words, and the frozen terminology table (story bible §3)

describe("the story's terminology table", () => {
  it("never gives a child a banned word and keeps every code unique", () => {
    const codes = TERMS.map((t) => t.code); // the stable ids data and tests use
    expect(new Set(codes).size).toBe(codes.length); // two terms sharing a code would make the table ambiguous
    for (const term of TERMS) {
      const childWords = term.child.toLowerCase().split(/[^a-z]+/); // the words a child hears or reads for this term
      for (const banned of BANNED_CHILD_WORDS) expect(childWords, `${term.code} uses "${banned}"`).not.toContain(banned); // writing rule: none of the banned words
    }
  });
});

const ALL_SKILLS = new Map<string, readonly string[]>([
  ...Object.values(SKILL_DAG).map((n) => [n.id, n.prerequisites] as const),
  ...CHARTED_SKILLS.map((s) => [s.id, s.prerequisites] as const),
]);
const placeOfSkill = new Map<string, { land: number; place: string }>();
for (const land of LANDS) for (const p of land.places) for (const s of p.skills) placeOfSkill.set(s, { land: land.order, place: p.id });

/** Every sentence a child hears or reads in the story data. */
function childLines(): string[] {
  const out: string[] = [];
  for (const land of LANDS) {
    out.push(land.arrival, land.farewell);
    for (const p of land.places) out.push(PLACE_NOTES[p.id].need, p.thanks, PLACE_NOTES[p.id].catchphrase, p.guide.fact); // the notes keep the copy rules too
  }
  return out;
}

describe("the saga's lands", () => {
  it("are fourteen lands in story order, one to seven places each, one to five skills a place", () => {
    expect(LANDS.map((l) => l.order)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]); // world-design §1: 14 lands
    for (const land of LANDS) {
      expect(land.places.length, land.name).toBeGreaterThanOrEqual(1); // every land has an area
      expect(land.places.length, land.name).toBeLessThanOrEqual(7); // and at most seven (the Jungle)
      for (const p of land.places) expect(p.skills.length, p.id).toBeGreaterThanOrEqual(1), expect(p.skills.length, p.id).toBeLessThanOrEqual(5); // Toucan Treetops carries five
    }
  });

  it("gives each land the number of areas in world-design §3", () => {
    const want: Record<string, number> = { jungle: 7, reef: 4, sky: 4, desert: 4, mountains: 4, savanna: 4, polar: 4, space: 4, waterfall: 6, orchard: 5, town: 5, grove: 4, canyon: 5, wetlands: 4 }; // world-design §3 headings
    expect(Object.fromEntries(LANDS.map((l) => [l.id, l.places.length]))).toEqual(want); // per-land area count
    expect(LANDS.reduce((n, l) => n + l.places.length, 0)).toBe(64); // world-design §1: 64 areas
  });

  it("puts every story land on the World map and every World land in the story", () => {
    expect(new Set(LANDS.map((l) => l.id))).toEqual(new Set(WORLD_LANDS.map((l) => l.id))); // the two lists hold the same ids
    expect(LANDS).toHaveLength(WORLD_LANDS.length); // and no id twice
  });

  it("gives every place a topic card and a unique id", () => {
    const ids = LANDS.flatMap((l) => l.places.map((p) => p.id)); // every place id in the World
    expect(new Set(ids).size).toBe(ids.length); // no id used twice
    for (const land of LANDS) for (const p of land.places) expect(p.topic.trim().length, p.id).toBeGreaterThan(0); // a topic word on every card
  });

  it("gives every place its land's subject, the first word of its topic card", () => {
    const subjectOf = new Map(WORLD_LANDS.map((l) => [l.id, l.subject])); // the World map's subject per land
    for (const land of LANDS) for (const p of land.places) expect(p.subject, p.id).toBe(subjectOf.get(land.id));
  });

  it("warms up only with easier skills of other live places, never a place's own or one that needs it", () => {
    const live = new Set(LANDS.filter((l) => l.status === "open").flatMap(livePlaces).flatMap((p) => p.skills)); // every playable skill
    const needs = (skill: string, target: string): boolean => (SKILL_DAG[skill]?.prerequisites ?? []).some((p) => p === target || needs(p, target)); // skill sits on target
    for (const land of LANDS) {
      for (const p of land.places) {
        if (land.status !== "open" || p.charted) expect(p.warmUp, p.id).toEqual([]); // no on-ramp until it opens
        expect(new Set(p.warmUp).size, p.id).toBe(p.warmUp.length); // no skill twice
        for (const w of p.warmUp) {
          expect(SKILL_DAG[w], `${p.id} warms up with ${w}`).toBeDefined(); // a skill the engine teaches
          expect(live.has(w), `${p.id} warms up with ${w}`).toBe(true); // homed in a live place, so it has a guide and a board
          expect(p.skills, `${p.id} warms up with its own ${w}`).not.toContain(w); // never one of its own
          for (const own of p.skills) expect(needs(w, own), `${p.id}: ${w} needs ${own}`).toBe(false); // easier: it never needs the place's own skills
        }
      }
    }
    // The contracts' lists (docs/curriculum/delivery/wave-0-1a.md §3 F0.5; Hammock Hollow's quick looks, wave-1b.md E7).
    const warmUp = Object.fromEntries(livePlaces(LANDS[0]).map((p) => [p.id, p.warmUp]));
    expect(warmUp).toEqual({
      number_meadow: [],
      fact_forest: ["number_sense.cardinality", "operations.number_bonds_10", "number_sense.count_sequence", "operations.join_separate_10"],
      place_valley: ["number_sense.cardinality"],
      balance_bay: ["fluency.add_within_20"],
      jaguar_rocks: ["number_sense.cardinality"],
      hammock_hollow: ["number_sense.cardinality", "number_sense.subitize"],
    });
  });

  it("opens the Jungle on the world map's own regions, ids and skills unchanged", () => {
    const jungle = LANDS[0];
    expect(jungle.status).toBe("open");
    expect(livePlaces(jungle).map((p) => [p.id, p.name, p.skills])).toEqual(REGIONS.map((r) => [r.id, r.name, r.skills])); // the live places are exactly the regions
    expect(livePlaces(jungle).map((p) => p.guide.sprite)).toEqual(REGIONS.map((r) => r.guide)); // and each is hosted by its region's guide
  });

  it("opens Jaguar Rocks and Hammock Hollow with Wave 1a and charts only Toucan Treetops, nowhere else", () => {
    expect(LANDS[0].places.map((p) => p.charted === true)).toEqual([false, false, false, false, false, true, false]); // only Toucan Treetops is still being painted
    expect(LANDS[0].places.slice(4).map((p) => p.id)).toEqual(["jaguar_rocks", "toucan_treetops", "hammock_hollow"]); // world-design §3 table 1
    for (const land of LANDS.filter((l) => l.status !== "open")) for (const p of land.places) expect(p.charted, p.id).toBeUndefined(); // the flag only marks areas of an open land
    for (const p of LANDS[0].places.filter((x) => x.charted)) for (const s of p.skills) expect(SKILL_DAG[s], s).toBeUndefined(); // a charted area has no playable skill
    const jaguar = LANDS[0].places.find((p) => p.id === "jaguar_rocks");
    expect(jaguar).toMatchObject({ subject: "math", topic: "More & Less" }); // the interim topic until its quick-looks kinds ship (contract D1)
    expect(jaguar?.guide.sprite).toBe("sage");
    expect(LANDS[0].places.find((p) => p.id === "hammock_hollow")).toMatchObject({ subject: "math", topic: "Adding & Taking Away", guide: { sprite: "zen" } });
  });

  it("gives every skill exactly one home, and every home skill exists", () => {
    const homes = LANDS.flatMap((l) => l.places.flatMap((p) => p.skills));
    expect(new Set(homes).size).toBe(homes.length);
    expect(new Set(homes)).toEqual(new Set(ALL_SKILLS.keys()));
  });

  it("keeps the charted skills apart from the engine's skills", () => {
    for (const s of CHARTED_SKILLS) expect(SKILL_DAG[s.id]).toBeUndefined();
    expect(new Set(CHARTED_SKILLS.map((s) => s.id)).size).toBe(CHARTED_SKILLS.length); // no charted id listed twice
  });

  it("never asks for a skill before the land that teaches its prerequisites", () => {
    for (const [skill, pre] of ALL_SKILLS) {
      for (const p of pre) {
        expect(ALL_SKILLS.has(p), `${skill} needs unknown ${p}`).toBe(true);
        expect(placeOfSkill.get(p)?.land ?? 0, `${skill} (land ${placeOfSkill.get(skill)?.land}) needs ${p}`).toBeLessThanOrEqual(placeOfSkill.get(skill)?.land ?? 0);
      }
    }
  });

  it("has no cycle in the whole skill graph", () => {
    const state = new Map<string, "visiting" | "done">();
    const visit = (id: string): boolean => {
      if (state.get(id) === "done") return false;
      if (state.get(id) === "visiting") return true;
      state.set(id, "visiting");
      const cyclic = (ALL_SKILLS.get(id) ?? []).some(visit);
      state.set(id, "done");
      return cyclic;
    };
    expect([...ALL_SKILLS.keys()].some(visit)).toBe(false);
  });

  it("gives each land one gateway or more for its finale to wait on", () => {
    const gateways = new Set([...Object.values(SKILL_DAG).filter((n) => n.gateway).map((n) => n.id), ...CHARTED_SKILLS.filter((s) => s.gateway).map((s) => s.id)]);
    for (const land of LANDS) expect(land.places.some((p) => p.skills.some((s) => gateways.has(s))), land.name).toBe(true);
  });

  it("gives every guide a sound, a catchphrase and a sourced animal fact", () => {
    for (const land of LANDS)
      for (const p of land.places) {
        expect(p.guide.sound.length).toBeGreaterThan(0);
        expect(p.guide.fact.length).toBeGreaterThan(0);
        expect(PLACE_NOTES[p.id].catchphrase.length, p.id).toBeGreaterThan(0);
        expect(PLACE_NOTES[p.id].factSource, `${p.guide.name}'s fact needs a source`).toMatch(/^https:\/\//);
      }
  });

  it("keeps the place notes complete: one per place, in story order, every field written, none for a stray id", () => {
    const placeIds = LANDS.flatMap((l) => l.places.map((p) => p.id)); // every place, charted areas too
    expect(Object.keys(PLACE_NOTES)).toEqual(placeIds); // same places, same order
    for (const [id, notes] of Object.entries(PLACE_NOTES)) {
      expect(Object.keys(notes).sort(), id).toEqual(["catchphrase", "factSource", "need"]);
      for (const words of [notes.need, notes.catchphrase, notes.factSource]) expect(words.trim().length, id).toBeGreaterThan(0);
    }
  });

  it("keeps the art direction complete: one painting note per land and per place, and none for a stray id", () => {
    const landIds = LANDS.map((l) => l.id); // every land, in saga order
    const placeIds = LANDS.flatMap((l) => l.places.map((p) => p.id)); // every place, charted areas too
    expect(Object.keys(LAND_ART)).toEqual(landIds); // same lands, same order
    expect(Object.keys(PLACE_ART)).toEqual(placeIds); // same places, same order
    for (const art of Object.values(LAND_ART)) for (const words of [art.palette, art.ambient, art.sound]) expect(words.trim().length).toBeGreaterThan(0);
    for (const art of Object.values(PLACE_ART)) for (const words of [art.stage, art.props]) expect(words.trim().length).toBeGreaterThan(0);
  });

  it("keeps the art direction and the place notes out of the app: no app module imports either", () => {
    const root = resolve(__dirname, ".."); // the repository
    const skip = new Set(["node_modules", "dist", "godot", "docs", "notebooks", "public", "android", "ios", "e2e", "scripts", "test-results"]); // not app code
    const importers: string[] = [];
    const walk = (dir: string): void => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        if (entry.name.startsWith(".") || skip.has(entry.name)) continue; // hidden folders and non-app trees
        const path = join(dir, entry.name);
        if (entry.isDirectory()) walk(path);
        else if (/\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name) && /(artDirection|placeNotes)["']/.test(readFileSync(path, "utf8"))) importers.push(path); // an app module naming one
      }
    };
    walk(root);
    // The painters' notes would ship to every tablet (about 4 KB gzip), the place notes about 2.5 KB (trim T1).
    expect(importers).toEqual([]);
  });

  it("never gives one animal two areas inside the same land", () => {
    for (const land of LANDS) {
      const names = land.places.map((p) => p.guide.name); // the guides of this land's areas
      expect(new Set(names).size, land.name).toBe(names.length); // world-design §5: no animal guides twice in a land
    }
  });

  it("writes every child line short, with no banned words and no idle numbers in decimals", () => {
    for (const line of childLines()) {
      for (const sentence of line.split(/(?<=[.!?])\s+/)) expect(sentence.split(/\s+/).length, sentence).toBeLessThanOrEqual(14);
      for (const w of BANNED_CHILD_WORDS) expect(line.toLowerCase(), line).not.toMatch(new RegExp(`\\b${w}\\b`));
      expect(line).not.toMatch(/\d\.\d/);
    }
  });
});

/** As if every skill had items to play. */
const EVERY_SKILL: ReadonlySet<string> = new Set(Object.keys(SKILL_DAG));
/** The 8 skills that had items before Wave 1a: what a save from then mastered. */
const FIRST_EIGHT = ["number_sense.count", "number_sense.cardinality", "number_sense.compare", "fluency.make_ten", "fluency.add_within_20", "place_value.teen", "place_value.two_digit", "equality.relation"];
/**
 * Wave 1a as integrated: every f95f5cd skill but Quick looks, written out so the set keeps its meaning as
 * Wave 1b adds skills (15 had items at f95f5cd; story problems had none, and counts as playable here).
 */
const WAVE_1A: ReadonlySet<string> = new Set([
  "number_sense.count", "number_sense.cardinality", "number_sense.compare", "fluency.make_ten", "fluency.add_within_20",
  "place_value.teen", "place_value.two_digit", "equality.relation", "number_sense.count_sequence", "number_sense.one_more_less",
  "number_sense.compare_numerals", "operations.join_separate_10", "operations.story_problems_10", "operations.number_bonds_10",
  "fluency.within_5", "equality.unknown_position",
]);
/** What a save that finished the Jungle in Wave 1a mastered: the 15 skills with items at f95f5cd. */
const WAVE_1A_MASTERED = [...WAVE_1A].filter((s) => s !== "operations.story_problems_10");
/** After Wave 1b every skill has items: Wave 1a's, Quick looks and the three new skills (contract E3). */
const WAVE_1B: ReadonlySet<string> = new Set([...WAVE_1A, "number_sense.subitize", "fluency.count_on", "fluency.doubles_near", "measurement.attributes"]);

describe("story progress", () => {
  const all = (ids: string[]) => Object.fromEntries(ids.map((s) => [s, 0.99]));
  const jungleSkills = livePlaces(LANDS[0]).flatMap((p) => p.skills); // the skills of the Jungle's six live places
  const FIRST_FOUR = ["number_meadow", "fact_forest", "place_valley", "balance_bay"]; // the places a save before Wave 1a could help

  // An existing save with the eight first skills mastered (owner decision, wave-0-1a.md "F0.5 and F0.6 as built").
  it("keeps an eight-skill save's four stamps, the Jungle and its souvenir while the new skills have no items", () => {
    const state = storyState({ pKnown: all(FIRST_EIGHT), playable: new Set(FIRST_EIGHT) }); // before any Wave 1a items ship
    expect(state.stamps).toEqual(FIRST_FOUR); // as before Wave 1a: the new places ask nothing yet
    expect(state.helpedLands).toEqual(["jungle"]);
    expect(state.souvenirs).toEqual(["Newton's compass"]);
    expect(state.places.jaguar_rocks).toBe("open"); // playable on the map, never stamped or named yet
    expect(state.places.hammock_hollow).toBe("open");
    const asks = dueBeats({ pKnown: all(FIRST_EIGHT), playable: new Set(FIRST_EIGHT) }).flatMap((b) => (b.ask ? [b.ask.placeId] : []));
    expect(asks.filter((id) => id === "jaguar_rocks" || id === "hammock_hollow")).toEqual([]); // Newton never sends the child where there is nothing to play
  });

  it("keeps those stamps through the rewards the save owns once Wave 1a's items ship", () => {
    const pKnown = all(FIRST_EIGHT);
    const bare = storyState({ pKnown, playable: WAVE_1A }); // count_sequence and unknown_position now have items
    expect(bare.stamps).toEqual(["fact_forest", "place_valley"]); // by mastery alone, two places now ask for more
    expect(bare.helpedLands).toEqual([]);
    const placesKept = new Set(FIRST_FOUR); // the thank-you stickers the save earned before
    const kept = storyState({ pKnown, playable: WAVE_1A, placesKept, landsKept: new Set(["jungle"]) });
    expect(kept.stamps).toEqual(FIRST_FOUR); // a stamp, once earned, is never taken back
    expect(kept.helpedLands).toEqual(["jungle"]);
    expect(kept.souvenirs).toEqual(["Newton's compass"]);
    const next = nextBeat({ pKnown, playable: WAVE_1A, placesKept, landsKept: new Set(["jungle"]) }, new Set(["prologue", ...FIRST_FOUR.map((p) => `place_helped:${p}`), "land_helped:jungle"]));
    expect(next).toBeNull(); // no thank-you is said twice
    const prologue = dueBeats({ pKnown, playable: WAVE_1A, placesKept })[0];
    expect(prologue.ask?.placeId).toBe("jaguar_rocks"); // the next place with something to play
  });

  it("lets a fresh save help Jaguar Rocks and the whole Jungle while Quick looks has no items", () => {
    const pKnown = all([...WAVE_1A]); // everything Wave 1a plays
    const state = storyState({ pKnown, playable: WAVE_1A });
    expect(state.places.jaguar_rocks).toBe("helped"); // one more, one less and comparing numbers are enough
    expect(state.helpedLands).toEqual(["jungle"]); // the Jungle can be finished
    expect(dueBeats({ pKnown, playable: WAVE_1A }).some((b) => b.key === "land_helped:jungle")).toBe(true); // with its farewell
    expect(storyState({ pKnown, playable: EVERY_SKILL }).places.jaguar_rocks).toBe("open"); // once Quick looks plays, it asks for that too
  });

  it("names only skills the graph knows in the frozen wave sets: 16 for Wave 1a, 20 for Wave 1b", () => {
    for (const s of WAVE_1B) expect(SKILL_DAG[s], s).toBeDefined();
    expect(WAVE_1A.size).toBe(16);
    expect(WAVE_1B.size).toBe(20);
  });

  it("once Wave 1b's items ship, Jaguar Rocks asks for quick looks (contract E21, E17)", () => {
    const jaguar = livePlaces(LANDS[0]).find((p) => p.id === "jaguar_rocks");
    if (!jaguar) throw new Error("Jaguar Rocks is not a live place");
    expect(placeGoal(jaguar, WAVE_1B)).toEqual(["number_sense.subitize", "number_sense.one_more_less", "number_sense.compare_numerals"]);
    // A save that knows every other skill: Jaguar Rocks is still open, and the story sends the child there.
    const pKnown = all([...WAVE_1B].filter((s) => s !== "number_sense.subitize"));
    const state = storyState({ pKnown, playable: WAVE_1B });
    expect(state.places.jaguar_rocks).toBe("open");
    expect(state.helpedLands).toEqual([]);
    expect(dueBeats({ pKnown, playable: WAVE_1B })[0].ask?.placeId).toBe("jaguar_rocks");
  });

  it("keeps a save's stamps, the Jungle and its souvenir when Wave 1b grows four goals after it finished the Jungle in 1a", () => {
    const pKnown = all(WAVE_1A_MASTERED); // every Wave 1a skill with items mastered
    expect(storyState({ pKnown, playable: new Set(WAVE_1A_MASTERED) }).helpedLands).toEqual(["jungle"]); // the Jungle finished at f95f5cd
    // By mastery alone, the four places whose goals grow in 1b now ask for more (E17).
    const bare = storyState({ pKnown, playable: WAVE_1B });
    expect(bare.stamps).toEqual(["number_meadow", "place_valley"]);
    expect(bare.helpedLands).toEqual([]);
    // The save owns every thank-you sticker and the Jungle's land sticker and background: nothing is taken back.
    const placesKept = new Set(REGIONS.map((r) => r.id));
    const kept = storyState({ pKnown, playable: WAVE_1B, placesKept, landsKept: new Set(["jungle"]) });
    expect(kept.stamps).toEqual(["number_meadow", "fact_forest", "place_valley", "balance_bay", "jaguar_rocks", "hammock_hollow"]);
    expect(kept.helpedLands).toEqual(["jungle"]);
    expect(kept.souvenirs).toEqual(["Newton's compass"]);
    const heard = new Set(["prologue", ...REGIONS.map((r) => `place_helped:${r.id}`), "land_helped:jungle"]);
    expect(nextBeat({ pKnown, playable: WAVE_1B, placesKept, landsKept: new Set(["jungle"]) }, heard)).toBeNull(); // no thank-you twice
  });

  it("asks of each place today exactly its skills that some item trains", () => {
    const withItems = new Set(CONTENT.flatMap((c) => c.skills)); // computed here, not read from the module under test
    for (const p of livePlaces(LANDS[0])) expect(placeGoal(p), p.id).toEqual(p.skills.filter((s) => withItems.has(s)));
  });

  it("starts with Newton's prologue pointing at Banana Grove, with every live Jungle place open", () => {
    const state = storyState({ pKnown: {} });
    expect(livePlaces(LANDS[0]).map((p) => state.places[p.id])).toEqual(["open", "open", "open", "open", "open", "open"]); // nothing is locked
    expect(Object.values(state.places)).not.toContain("waiting"); // the old locked state is gone
    expect(state.places.shell_beach).toBe("charted");
    const beat = nextBeat({ pKnown: {} }, new Set());
    expect(beat?.key).toBe("prologue");
    expect(beat?.ask?.placeId).toBe("number_meadow"); // the first place in story order
  });

  it("keeps the Jungle's charted area out of every story state and moment", () => {
    const state = storyState({ pKnown: {} });
    expect(state.places.toucan_treetops).toBe("charted"); // never open
    for (const id of ["jaguar_rocks", "hammock_hollow"]) expect(state.places[id], id).toBe("open"); // opened with Wave 1a
    expect(livePlaces(LANDS[0])).toHaveLength(6); // the journey's six stations
    const keys = allStoryBeats().map((b) => `${b.key} ${b.placeId ?? ""} ${b.ask?.placeId ?? ""}`); // every moment the narration renders, with the places it names
    expect(keys.some((k) => /toucan_treetops/.test(k))).toBe(false); // no moment names the charted area
  });

  it("gives the new places their moments once their skills have items, and names none before", () => {
    const moments = (playable: ReadonlySet<string>) => allStoryBeats(LANDS, playable).map((b) => `${b.key} ${b.placeId ?? ""} ${b.ask?.placeId ?? ""}`);
    const later = moments(EVERY_SKILL); // every skill playable
    for (const id of ["jaguar_rocks", "hammock_hollow"]) expect(later.some((k) => k.includes(`place_helped:${id}`)), id).toBe(true); // their thank-you moments
    const before = moments(new Set(FIRST_EIGHT)); // only the eight first skills playable
    for (const id of ["jaguar_rocks", "hammock_hollow"]) expect(before.some((k) => k.includes(id)), id).toBe(false); // never thanked, named or visited
    expect(before.some((k) => k.startsWith("land_helped:jungle"))).toBe(true); // the Jungle can still be helped
  });

  it("thanks the child for a helped place, stamps it, and points to the next open place", () => {
    const pKnown = all(LANDS[0].places[0].skills);
    const state = storyState({ pKnown });
    expect(state.stamps).toEqual(["number_meadow"]);
    const beat = nextBeat({ pKnown }, new Set(["prologue"]));
    expect(beat?.kind).toBe("place_helped");
    expect(beat?.speaker).toBe("beaker");
    expect(beat?.ask?.placeId).toBe("fact_forest");
  });

  it("gives the souvenir when the whole Jungle is helped, and says the reef is being painted", () => {
    const pKnown = all(jungleSkills);
    const state = storyState({ pKnown });
    expect(state.helpedLands).toEqual(["jungle"]);
    expect(state.souvenirs).toEqual(["Newton's compass"]);
    expect(state.currentLand.id).toBe("jungle");
    const land = dueBeats({ pKnown }).find((b) => b.kind === "land_helped");
    expect(land?.lines.join(" ")).toMatch(/Coral Reef is being painted/);
  });

  it("shows each moment once, in order", () => {
    const pKnown = all(jungleSkills);
    const seen = new Set<string>();
    const shown: string[] = [];
    for (let b = nextBeat({ pKnown }, seen); b; b = nextBeat({ pKnown }, seen)) {
      shown.push(b.key);
      seen.add(b.key);
    }
    const asking = livePlaces(LANDS[0]).filter((p) => placeGoal(p).length > 0); // the places with something to play today
    expect(shown).toEqual(["prologue", ...asking.map((p) => `place_helped:${p.id}`), "land_helped:jungle"]); // a stamp each, then the souvenir
  });

  it("asks the child back to a place once a day when a mastered skill is due for review", () => {
    const pKnown = all(jungleSkills);
    const input = { pKnown, dueReview: new Set(["fluency.make_ten"]), today: "2026-10-18" };
    const visit = dueBeats(input).find((b) => b.kind === "visit_back");
    expect(visit?.key).toBe("visit_back:2026-10-18");
    expect(visit?.placeId).toBe("fact_forest");
    expect(visit?.lines.join(" ")).not.toMatch(/forgot/i);
    expect(dueBeats({ ...input, today: "2026-10-19" }).find((b) => b.kind === "visit_back")?.key).toBe("visit_back:2026-10-19");
  });

  it("opens every live place of an open land from the start, never a charted one", () => {
    const state = storyState({ pKnown: {} });
    expect(livePlaces(LANDS[0]).every((p) => state.places[p.id] === "open")).toBe(true); // every live place is open
    expect(LANDS[0].places.filter((p) => p.charted).every((p) => state.places[p.id] === "charted")).toBe(true); // a charted area never does
    expect(state.places.kelp_forest).toBe("charted");
  });

  it("keeps a stamp once earned, even when one review slip drops the skill under the bar", () => {
    const skills = LANDS[0].places[0].skills;
    const pKnown = { ...all(skills), [skills[0]]: 0.92 };
    expect(storyState({ pKnown }).places.number_meadow).not.toBe("helped");
    expect(storyState({ pKnown, earned: new Set(skills) }).places.number_meadow).toBe("helped");
  });

  it("uses the local calendar day for the once-a-day visit", () => {
    expect(localDay(new Date(2026, 9, 18, 23, 30))).toBe("2026-10-18");
    expect(localDay(new Date(2026, 0, 5, 0, 5))).toBe("2026-01-05");
  });

  it("says a new land's arrival only after the land before it is helped", () => {
    const lands = LANDS.slice(0, 2).map((l) => ({ ...l, status: "open" as const }));
    const reef = lands[1].places.flatMap((p) => p.skills);
    expect(reef.length).toBeGreaterThan(0);
    expect(dueBeats({ pKnown: {} }, lands).some((b) => b.kind === "arrive_land")).toBe(false);
    expect(dueBeats({ pKnown: all(jungleSkills) }, lands).some((b) => b.key === "arrive_land:reef")).toBe(true);
  });

  it("never points the prologue at a place already helped", () => {
    const beat = dueBeats({ pKnown: all(jungleSkills) })[0];
    expect(beat.key).toBe("prologue");
    expect(beat.ask).toBeUndefined();
  });
});
