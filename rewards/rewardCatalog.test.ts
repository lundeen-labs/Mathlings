/**
 * Catalogue invariants (expansion plan §8 Wave A tests): unique ids; every skill, place and land a
 * rule names exists in `mastery/dag.ts` or `story/lands.ts` and can actually be earned; every item
 * has a plain-words rule and a picture file that exists under `public/`.
 */

import { describe, it, expect, vi } from "vitest"; // repo convention: import the test API explicitly
import { createElement } from "react"; // the chooser is rendered without JSX in this .ts file
import { render, screen } from "@testing-library/react"; // render and query the views
import userEvent from "@testing-library/user-event"; // real click events
import ChooserView from "./ChooserView"; // where a child picks a buddy
import { hasPicture, NameCard, rewardArtUrl } from "./rewardArt"; // name cards and picture URLs
import { existsSync } from "node:fs"; // checks art files on disk
import { resolve } from "node:path"; // builds the path to `public/`
import { SKILL_DAG } from "../mastery/dag"; // the skills that exist
import { LANDS, livePlaces } from "../story/lands"; // the places and lands that exist
import { frameUrl } from "../game/characters/sprites"; // the app's own sprite URL builder
import { sceneUrl } from "../game/environment/JungleBackdrop"; // the app's own scene URL builder
import { MATHLINGS, REGIONS } from "./catalog"; // the 17 Mathlings the characters must mirror, and the Jungle places
import {
  BACKGROUNDS, // scenery items
  CHARACTERS, // Mathling companions
  GUIDE_PICTURED_MATHLINGS, // the Mathlings pictured by their guide since before Wave 1a
  NAME_CARD, // the art of a Mathling with no picture yet
  REWARD_CATALOGUE, // every item
  SKILL_STICKER_ORDER, // the order skills joined each place
  STICKERS, // sticker items
  THEMES, // theme items
  describeRule, // the plain-words rule writer
  rewardById, // id lookup
  sceneArt, // scene art builder
  spriteArt, // sprite art builder
} from "./rewardCatalog";
import { landSkills, placeSkills } from "./earn"; // skill resolution for place and land rules
import { REWARD_KINDS } from "./rewardTypes"; // the four kinds

const PUBLIC_DIR = resolve(__dirname, "../public"); // where shipped art lives
const EVERY_SKILL = new Set(Object.keys(SKILL_DAG)); // as if every skill had items to play

describe("rewards/rewardCatalog", () => {
  it("gives every item a unique id across all kinds", () => {
    const ids = REWARD_CATALOGUE.map((r) => r.id); // every id in the catalogue
    expect(new Set(ids).size).toBe(ids.length); // no id appears twice
  });

  it("has the planned counts per kind (a sticker per skill and place, the 20 Mathlings)", () => {
    expect(STICKERS.length).toBe(31); // 20 skills + 6 places + 1 land + 4 milestones
    expect(CHARACTERS.length).toBe(20); // the 20 Mathlings
    expect(BACKGROUNDS.length).toBe(6); // jungle path + 4 painted places + whole map
    expect(THEMES.length).toBe(7); // default, calm, high contrast + 4 decorative
    expect(REWARD_CATALOGUE.length).toBe(64); // the sum
    for (const r of REWARD_CATALOGUE) expect(REWARD_KINDS).toContain(r.kind); // only the four kinds
  });

  it("gives a background only to a place whose own painting ships (not Jaguar Rocks or Hammock Hollow yet)", () => {
    const places = BACKGROUNDS.map((b) => b.id).filter((id) => id !== "background.journey" && id !== "background.jungle_map");
    expect(places).toEqual(["background.number_meadow", "background.fact_forest", "background.place_valley", "background.balance_bay"]);
    expect(rewardById("sticker.place.jaguar_rocks")?.rule).toEqual({ type: "placeHelped", place: "jaguar_rocks" }); // its thank-you sticker still counts
    expect(rewardById("sticker.place.hammock_hollow")?.rule).toEqual({ type: "placeHelped", place: "hammock_hollow" });
  });

  it("keeps the picture of every skill sticker a child could own before Wave 1a", () => {
    // The art at 56bc625, before count_sequence went in second at Banana Grove: a saved sticker never changes its picture.
    const before: Record<string, string> = {
      "sticker.skill.tally": "sprites/beaker/celebrate1_01.webp",
      "sticker.skill.howmany": "sprites/beaker/celebrate2_01.webp",
      "sticker.skill.moreless": "sprites/beaker/celebrate3_01.webp",
      "sticker.skill.tenny": "sprites/rhythm/celebrate1_01.webp",
      "sticker.skill.sumo": "sprites/rhythm/celebrate2_01.webp",
      "sticker.skill.teenie": "sprites/atlas/celebrate1_01.webp",
      "sticker.skill.rodney": "sprites/atlas/celebrate2_01.webp",
      "sticker.skill.equa": "sprites/pixel/celebrate1_01.webp",
    };
    for (const [id, file] of Object.entries(before)) expect(rewardById(id)?.art.file, id).toBe(file); // same picture as before
    const book = STICKERS.filter((s) => s.id.startsWith("sticker.skill.")).map((s) => s.id); // the sticker book's skill pages, in order
    expect(book.filter((id) => id in before)).toEqual(Object.keys(before)); // and in the same order as before
  });

  it("lists exactly each place's skills in the order they joined it, new skills last", () => {
    expect(Object.keys(SKILL_STICKER_ORDER)).toEqual(REGIONS.map((r) => r.id)); // one list per Jungle place
    for (const r of REGIONS) expect([...SKILL_STICKER_ORDER[r.id]].sort(), r.id).toEqual([...r.skills].sort()); // the same skills
    expect(SKILL_STICKER_ORDER.number_meadow.at(-1)).toBe("number_sense.count_sequence"); // joined Banana Grove in Wave 1a
    // Wave 1b appends (contract E4): a sticker a child already owns keeps its place and picture.
    expect(SKILL_STICKER_ORDER.fact_forest).toEqual(["fluency.make_ten", "fluency.add_within_20", "fluency.count_on", "fluency.doubles_near"]);
    expect(SKILL_STICKER_ORDER.balance_bay).toEqual(["equality.relation", "equality.unknown_position", "measurement.attributes"]); // unknown_position joined in Wave 1a
  });

  it("reuses the 20 Mathlings as characters with the same ids, names and skills", () => {
    expect(CHARACTERS.map((c) => c.id)).toEqual(MATHLINGS.map((m) => m.id)); // same ids, same order: old saves keep working
    for (const m of MATHLINGS) {
      const c = rewardById(m.id); // the character item for this Mathling
      expect(c?.kind).toBe("character"); // it is a character
      expect(c?.name).toBe(m.name); // the name comes from the Mathling data, not a copy
      expect(c?.rule).toEqual({ type: "skillMastered", skill: m.skill }); // earned as before: master its skill
    }
  });

  it("names only skills that exist in the mastery DAG", () => {
    for (const r of REWARD_CATALOGUE) {
      if (r.rule.type === "skillMastered") expect(SKILL_DAG[r.rule.skill], r.id).toBeDefined(); // the skill is in the graph
    }
  });

  it("names only live places and lands from story/lands.ts, whose skills all exist in the DAG", () => {
    const livePlaceIds = new Set(LANDS.flatMap((l) => livePlaces(l).map((p) => p.id))); // places that count today
    const landIds = new Set(LANDS.map((l) => l.id)); // every land
    for (const r of REWARD_CATALOGUE) {
      // Whether it can be helped once every skill has items (today a place whose skills have none yet,
      // such as Jaguar Rocks before One More Banana ships, asks for nothing and waits).
      if (r.rule.type === "placeHelped") {
        expect(livePlaceIds.has(r.rule.place), r.id).toBe(true); // the place exists and is live
        const skills = placeSkills(r.rule.place, EVERY_SKILL); // what helping it means
        expect(skills.length, r.id).toBeGreaterThan(0); // it can be helped
        for (const s of skills) expect(SKILL_DAG[s], `${r.id} ${s}`).toBeDefined(); // every skill is in the graph
      }
      if (r.rule.type === "landHelped") {
        expect(landIds.has(r.rule.land), r.id).toBe(true); // the land exists
        const skills = landSkills(r.rule.land, EVERY_SKILL); // what helping it means
        expect(skills.length, r.id).toBeGreaterThan(0); // it can be helped
        for (const s of skills) expect(SKILL_DAG[s], `${r.id} ${s}`).toBeDefined(); // every skill is in the graph
      }
    }
  });

  it("keeps skill-count milestones reachable with the skills that exist", () => {
    const total = Object.keys(SKILL_DAG).length; // how many skills can be mastered today
    for (const r of REWARD_CATALOGUE) {
      if (r.rule.type === "skillsMasteredCount") {
        expect(r.rule.count, r.id).toBeGreaterThanOrEqual(1); // never earned by doing nothing
        expect(r.rule.count, r.id).toBeLessThanOrEqual(total); // never out of reach
      }
    }
  });

  it("gives every item a child-facing name and a plain-words rule that matches its rule", () => {
    for (const r of REWARD_CATALOGUE) {
      expect(r.name.trim().length, r.id).toBeGreaterThan(0); // a name to read and hear
      expect(r.ruleText, r.id).toBe(describeRule(r.rule)); // the sentence is written from the rule itself
      expect(r.ruleText, r.id).toMatch(/^(Earned by|Always yours)/); // reads as a rule a grown-up understands
      expect(r.ruleText, r.id).not.toMatch(/\b(streak|hurry|before it|limited|random|chance)\b/i); // no pressure or luck words
    }
  });

  it("writes rules in plain words", () => {
    expect(rewardById("sticker.skill.tenny")?.ruleText).toBe("Earned by mastering making ten"); // the plan's own example
    expect(rewardById("background.number_meadow")?.ruleText).toBe("Earned by helping Banana Grove (mastering all of its skills)"); // a place rule
    expect(rewardById("sticker.land.jungle")?.ruleText).toBe("Earned by helping every place in Mathlings Jungle"); // a land rule
    expect(rewardById("sticker.milestone.1")?.ruleText).toBe("Earned by mastering 1 skill in all"); // singular
    expect(rewardById("theme.autumn")?.ruleText).toBe("Earned by mastering 8 skills in all"); // plural
  });

  it("points every item with a picture at an art file that exists under public/", () => {
    const pictured = REWARD_CATALOGUE.filter((r) => r.art.source !== "name-card"); // every item but the name cards
    const missing = pictured.filter((r) => r.art.file === "" || !existsSync(resolve(PUBLIC_DIR, r.art.file))).map((r) => `${r.id}: ${r.art.file}`); // items whose picture is absent
    expect(missing).toEqual([]); // every picture ships
  });

  it("shows the first eight Mathlings as their guide's picture, as before, and every later one as a name card", () => {
    // The pictures at 56bc625: each borrows its place's guide's first idle frame, so a chosen buddy keeps its look.
    const before: Record<string, string> = {
      tally: "sprites/beaker/idle_01.webp",
      howmany: "sprites/beaker/idle_01.webp",
      moreless: "sprites/beaker/idle_01.webp",
      tenny: "sprites/rhythm/idle_01.webp",
      sumo: "sprites/rhythm/idle_01.webp",
      teenie: "sprites/atlas/idle_01.webp",
      rodney: "sprites/atlas/idle_01.webp",
      equa: "sprites/pixel/idle_01.webp",
    };
    expect([...GUIDE_PICTURED_MATHLINGS].sort()).toEqual(Object.keys(before).sort());
    for (const [id, file] of Object.entries(before)) expect(rewardById(id)?.art, id).toEqual({ source: "character-sprite", file });
    // The nine Wave 1a Mathlings (contract D6) and the three of Wave 1b (E5): their name only, never another animal's picture.
    const named = ["nexty", "oneup", "biggie", "peeka", "hopsy", "fable", "bondi", "fivey", "riddle", "onny", "twinny", "hefty"];
    expect(CHARACTERS.filter((c) => c.art.source === "name-card").map((c) => c.id)).toEqual(named);
    for (const id of named) expect(rewardById(id)?.art, id).toEqual(NAME_CARD);
    expect(NAME_CARD).toEqual({ source: "name-card", file: "" }); // no file to load
    for (const r of REWARD_CATALOGUE) if (r.kind !== "character") expect(r.art.source, r.id).not.toBe("name-card"); // only Mathlings wait for art
  });

  it("gives a name card no picture URL, so nothing is loaded for it", () => {
    const peeka = rewardById("peeka");
    const tally = rewardById("tally");
    if (!peeka || !tally) throw new Error("the catalogue lost a Mathling");
    expect(hasPicture(peeka)).toBe(false);
    expect(rewardArtUrl(peeka)).toBe("");
    expect(hasPicture(tally)).toBe(true);
    expect(rewardArtUrl(tally).endsWith("sprites/beaker/idle_01.webp")).toBe(true);
  });

  it("draws a name card in the chooser as the Mathling's name only: no image, the name as its words", async () => {
    const user = userEvent.setup(); // a simulated child
    const onChoose = vi.fn(); // the shell's save
    render(createElement(ChooserView, { owned: new Set(["peeka"]), choices: {}, onChoose, onBack: vi.fn() })); // Peeka earned
    await user.click(screen.getByTestId("chooser-kind-companion")); // open Buddy
    const card = screen.getByTestId("choice-peeka");
    expect(card.querySelector("img")).toBeNull(); // never a picture
    expect(card.querySelector('[data-shape="name-card"]')).toHaveTextContent("Peeka"); // its name, large, in the picture's place
    expect(card).toHaveAccessibleName("Peeka");
    await user.click(card);
    expect(onChoose).toHaveBeenCalledWith("companion", "peeka"); // a name card is picked like any buddy
    const locked = screen.getByTestId("choice-bondi"); // not earned yet
    expect(locked).toBeDisabled();
    expect(locked.querySelector('[data-shape="name-card"]')).toHaveTextContent("Bondi"); // still its name, softened
    expect(screen.getByTestId("choice-tally").querySelector("img")).not.toBeNull(); // a pictured Mathling keeps its picture
  });

  it("draws the NameCard with the name only", () => {
    render(createElement(NameCard, { name: "Fivey" }));
    const card = screen.getByText("Fivey");
    expect(card).toHaveAttribute("data-shape", "name-card");
    expect(card.querySelector("img, svg")).toBeNull(); // no drawing of any kind
  });

  it("builds art paths exactly as the app's own sprite and scene URL builders do", () => {
    vi.stubEnv("BASE_URL", "/"); // the app's base path, as Vite sets it
    expect(frameUrl("beaker", "celebrate2", 1).endsWith(`/${spriteArt("beaker", "celebrate2", 1).file}`)).toBe(true); // same sprite file
    expect(sceneUrl("pond", 1).endsWith(`/${sceneArt("pond", 1).file}`)).toBe(true); // same scene file
    vi.unstubAllEnvs(); // restore the environment for other tests
  });
});
