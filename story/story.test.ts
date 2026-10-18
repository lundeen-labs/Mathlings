import { describe, expect, it } from "vitest";
import { SKILL_DAG } from "../mastery/dag";
import { REGIONS } from "../rewards/catalog";
import { LANDS } from "./lands";
import { dueBeats, localDay, nextBeat, storyState } from "./progress";
import { CHARTED_SKILLS } from "./skills";
import { BANNED_CHILD_WORDS } from "./terms";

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
    for (const p of land.places) out.push(p.need, p.thanks, p.guide.catchphrase, p.guide.fact);
  }
  return out;
}

describe("the saga's lands", () => {
  it("are eight lands in story order, four places each, one to three skills a place", () => {
    expect(LANDS.map((l) => l.order)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    for (const land of LANDS) {
      expect(land.places).toHaveLength(4);
      for (const p of land.places) expect(p.skills.length).toBeGreaterThanOrEqual(1), expect(p.skills.length).toBeLessThanOrEqual(3);
    }
  });

  it("opens the Jungle on the world map's own regions, ids and skills unchanged", () => {
    const jungle = LANDS[0];
    expect(jungle.status).toBe("open");
    expect(jungle.places.map((p) => [p.id, p.name, p.skills])).toEqual(REGIONS.map((r) => [r.id, r.name, r.skills]));
  });

  it("gives every skill exactly one home, and every home skill exists", () => {
    const homes = LANDS.flatMap((l) => l.places.flatMap((p) => p.skills));
    expect(new Set(homes).size).toBe(homes.length);
    expect(new Set(homes)).toEqual(new Set(ALL_SKILLS.keys()));
  });

  it("keeps the charted skills apart from the engine's skills", () => {
    for (const s of CHARTED_SKILLS) expect(SKILL_DAG[s.id]).toBeUndefined();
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
        expect(p.guide.catchphrase.length).toBeGreaterThan(0);
        expect(p.guide.factSource, `${p.guide.name}'s fact needs a source`).toMatch(/^https:\/\//);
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

describe("story progress", () => {
  const all = (ids: string[]) => Object.fromEntries(ids.map((s) => [s, 0.99]));
  const jungleSkills = LANDS[0].places.flatMap((p) => p.skills);

  it("starts with Newton's prologue and only Banana Grove open", () => {
    const state = storyState({ pKnown: {} });
    expect(state.places.number_meadow).toBe("open");
    expect([state.places.fact_forest, state.places.place_valley, state.places.balance_bay]).toEqual(["waiting", "waiting", "waiting"]);
    expect(state.places.shell_beach).toBe("charted");
    const beat = nextBeat({ pKnown: {} }, new Set());
    expect(beat?.key).toBe("prologue");
    expect(beat?.ask?.placeId).toBe("number_meadow");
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
    expect(shown).toEqual(["prologue", ...LANDS[0].places.map((p) => `place_helped:${p.id}`), "land_helped:jungle"]);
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

  it("opens every place of an open land with the grown-up's unlock, never a charted one", () => {
    const state = storyState({ pKnown: {}, bypassLocks: true });
    expect(LANDS[0].places.every((p) => state.places[p.id] === "open")).toBe(true);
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
