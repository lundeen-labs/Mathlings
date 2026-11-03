/**
 * The project's non-negotiables for rewards (CLAUDE.md "no loot/variable-ratio rewards", "no
 * timers", "no punitive streaks"; expansion plan §4 "Accessibility is never a reward"): no rule
 * type is random, timed or streak-based, and the calm and high-contrast themes are never locked.
 */

import { describe, it, expect, vi } from "vitest"; // repo convention: import the test API explicitly
import { readFileSync } from "node:fs"; // reads the engine's source text
import { resolve } from "node:path"; // builds the source file paths
import { earnedItems, isAvailable } from "./earn"; // the engine
import { ALWAYS_OWNED_THEME_IDS, REWARD_CATALOGUE, rewardById } from "./rewardCatalog"; // the catalogue
import { EARN_RULE_TYPES, EARN_RULE_TYPES_COMPLETE } from "./rewardTypes"; // every rule type there is

/** The engine's own source files, which must not reach for chance or the clock. */
const ENGINE_FILES = ["rewardTypes.ts", "rewardCatalog.ts", "earn.ts"].map((f) => resolve(__dirname, f)); // absolute paths

/** Source text with comments removed, so the words in a comment do not count as code. */
function codeOf(path: string): string {
  return readFileSync(path, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, ""); // strip block, then line comments
}

describe("rewards: no variable-ratio, timed or streak rules", () => {
  it("has exactly the deterministic mastery rule types and no others", () => {
    expect(EARN_RULE_TYPES_COMPLETE).toBe(true); // the list names every variant of the union
    expect([...EARN_RULE_TYPES].sort()).toEqual(["alwaysOwned", "landHelped", "placeHelped", "skillMastered", "skillsMasteredCount"]); // the whole set
  });

  it("has no rule type whose name suggests chance, time or streaks", () => {
    for (const t of EARN_RULE_TYPES) expect(t).not.toMatch(/random|chance|loot|gacha|lucky|daily|timed|timer|time|streak|inARow|deadline|expire|season/i); // forbidden mechanics
  });

  it("uses only known rule types in the catalogue", () => {
    for (const r of REWARD_CATALOGUE) expect(EARN_RULE_TYPES as readonly string[]).toContain(r.rule.type); // nothing outside the list
  });

  it("never calls Math.random, crypto or the clock in the engine's code", () => {
    for (const file of ENGINE_FILES) {
      const code = codeOf(file); // the file's code without comments
      expect(code, file).not.toMatch(/Math\.random|crypto\.|getRandomValues|Date\.now|new Date|performance\.now|setTimeout|setInterval/); // no chance, no clock
    }
  });

  it("gives the same awards whatever the clock says", () => {
    vi.useFakeTimers(); // control the clock
    const mastery = { "number_sense.count": { pKnown: 1 } }; // one skill mastered
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z")); // a winter morning
    const winter = earnedItems(mastery, new Set()).map((r) => r.id); // awards then
    vi.setSystemTime(new Date("2026-07-15T23:59:59Z")); // a summer night
    const summer = earnedItems(mastery, new Set()).map((r) => r.id); // awards now
    vi.useRealTimers(); // restore the clock
    expect(summer).toEqual(winter); // time changes nothing
  });
});

describe("rewards: accessibility is never a reward", () => {
  it("keeps the default, calm and high-contrast themes always owned", () => {
    expect(ALWAYS_OWNED_THEME_IDS).toEqual(["theme.default", "theme.calm", "theme.high_contrast"]); // the three free themes
    for (const id of ALWAYS_OWNED_THEME_IDS) {
      const theme = rewardById(id); // the catalogue item
      expect(theme?.kind, id).toBe("theme"); // it is a theme
      expect(theme?.rule, id).toEqual({ type: "alwaysOwned" }); // never locked
      expect(isAvailable(theme!, new Set()), id).toBe(true); // choosable with nothing owned and nothing mastered
    }
  });

  it("finds the calm and high-contrast themes by name, so a renamed id cannot slip past", () => {
    const names = REWARD_CATALOGUE.filter((r) => r.kind === "theme" && r.rule.type === "alwaysOwned").map((r) => r.name); // free themes by name
    expect(names).toContain("Calm"); // calm is free
    expect(names).toContain("High contrast"); // high contrast is free
  });

  it("offers a starting background that is always owned", () => {
    const free = REWARD_CATALOGUE.filter((r) => r.kind === "background" && r.rule.type === "alwaysOwned"); // free scenery
    expect(free.length).toBeGreaterThanOrEqual(1); // there is always something to choose
  });
});
