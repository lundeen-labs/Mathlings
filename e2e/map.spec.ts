import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { backToMap, openWorldMap, placeOpened } from "./helpers";

/**
 * The Jungle map on a fresh profile (docs/curriculum/architecture.md §3): every place is open and plays,
 * nothing on the map counts progress, Newton's pick is announced, the label chips stay clear of each
 * other and of the guides, and axe finds nothing serious. Runs on every project (laptop, iPad, sideways
 * phone); the config asks for reduced motion, so Newton stands at his pick at once and a still ring marks it.
 */

/** Every live Jungle region, in map order (scripts/regions.json, written from REGIONS by `npm run godot:data`). */
const REGIONS: { id: string; name: string }[] = JSON.parse(readFileSync(new URL("../scripts/regions.json", import.meta.url), "utf8")).regions;

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

test.describe("the Jungle map", () => {
  test("on a fresh profile every station opens an activity or the practice fallback, by pointer and by keyboard", async ({ page }) => {
    await openWorldMap(page);
    expect(REGIONS.length).toBeGreaterThanOrEqual(6); // the six live places since Wave 1a
    const opened: Record<string, string> = {};
    for (const region of REGIONS) {
      await page.getByTestId(`region-${region.id}`).click(); // the pointer: Playwright checks the tap lands on the station
      opened[region.id] = await placeOpened(page);
      await backToMap(page);
    }
    expect(opened.number_meadow).toBe("board"); // Banana Grove always has something to play
    for (const region of [REGIONS[0], REGIONS[REGIONS.length - 1]]) {
      await page.getByTestId(`region-${region.id}`).focus(); // the keyboard
      await page.keyboard.press("Enter");
      expect(await placeOpened(page), region.id).toBe(opened[region.id]);
      await backToMap(page);
    }
  });

  test("shows no progress numerals: only a topic may hold a digit", async ({ page }) => {
    await openWorldMap(page);
    const text = await page.getByTestId("world-map").evaluate((map) => {
      const copy = map.cloneNode(true) as HTMLElement;
      for (const topic of copy.querySelectorAll('[data-testid^="topic-"]')) topic.remove(); // "Adding to 20" names a topic, not a count
      return copy.textContent ?? "";
    });
    expect(text).not.toMatch(/\d/);
    await expect(page.getByTestId("world-map").getByRole("progressbar")).toHaveCount(0);
  });

  test("Newton announces his pick: he stands there, a ring marks it, and the status line says it", async ({ page }) => {
    await openWorldMap(page);
    const station = page.getByTestId("region-number_meadow"); // a fresh profile: counting is ready at Banana Grove
    await expect(page.getByTestId("world-map")).toHaveAttribute("data-suggested", "number_meadow");
    await expect(page.getByTestId("map-voice")).toHaveText("Want to visit Banana Grove?");
    await expect(station).toHaveAttribute("data-suggested", "true");
    await expect(station).toHaveAccessibleName("Banana Grove. Math, counting."); // the label's spoken form
    await expect(station).toHaveAccessibleDescription(/Newton suggests this place\./);
    await expect(page.getByTestId("map-host")).toHaveAttribute("data-station", "number_meadow");
    await expect(page.getByTestId("pick-ring")).toHaveAttribute("data-region", "number_meadow"); // still, under reduced motion
    for (const region of REGIONS.filter((r) => r.id !== "number_meadow")) {
      await expect(page.getByTestId(`region-${region.id}`)).toHaveAttribute("data-suggested", "false");
      await expect(page.getByTestId(`region-${region.id}`)).not.toHaveAccessibleName(/not ready|locked/i);
    }
  });

  test("the label chips: at most two lines, clear of each other and of every guide, each subject pill uncovered", async ({ page }) => {
    await openWorldMap(page);
    await page.waitForTimeout(1200); // the stations finish sliding in (jg-card-in, about 1 s for six)
    const report = await page.evaluate(() => {
      type Box = { x0: number; y0: number; x1: number; y1: number };
      const box = (el: Element): Box => {
        const r = el.getBoundingClientRect();
        return { x0: r.left, y0: r.top, x1: r.right, y1: r.bottom };
      };
      const meet = (a: Box, b: Box) => Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 0.5 && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 0.5;
      const stations = [...document.querySelectorAll<HTMLElement>('[data-testid^="region-"]')].map((el) => ({ id: el.dataset.testid?.slice(7) ?? "", el }));
      const shown = stations.filter((s) => getComputedStyle(document.querySelector(`[data-testid="topic-${s.id}"]`) as Element).visibility !== "hidden");
      const problems: string[] = [];
      for (const s of shown) {
        const chip = document.querySelector(`[data-testid="topic-${s.id}"]`) as HTMLElement;
        const style = getComputedStyle(chip);
        const lines = Math.round((chip.clientHeight - Number.parseFloat(style.paddingTop) - Number.parseFloat(style.paddingBottom)) / Number.parseFloat(style.lineHeight));
        if (lines > 2) problems.push(`${s.id}: ${lines} lines`);
        const font = Number.parseFloat(style.fontSize);
        if (font < 16 || font > 20) problems.push(`${s.id}: ${font} px`);
        const b = box(chip);
        if (b.x0 < 0 || b.x1 > innerWidth || b.y0 < 0) problems.push(`${s.id}: off the screen`);
        for (const o of shown) if (o.id > s.id && meet(b, box(document.querySelector(`[data-testid="topic-${o.id}"]`) as Element))) problems.push(`${s.id} chip over ${o.id} chip`);
        for (const o of stations) if (meet(b, box(o.el))) problems.push(`${s.id} chip over ${o.id} guide`);
        const pill = (document.querySelector(`[data-testid="subject-${s.id}"]`) as Element).getBoundingClientRect();
        const hit = document.elementFromPoint(pill.left + pill.width / 2, pill.top + pill.height / 2);
        if (!s.el.contains(hit)) problems.push(`${s.id} pill covered by ${hit?.getAttribute("data-testid") ?? hit?.tagName}`);
      }
      // The pick's station is focused on a fresh map, so its chip always shows.
      const pick = document.querySelector('[data-testid="world-map"]')?.getAttribute("data-suggested");
      return { problems, shown: shown.map((s) => s.id), pick };
    });
    expect(report.problems).toEqual([]);
    expect(report.shown).toContain(report.pick);
  });

  test("axe finds no serious or critical issue on the map with Newton's pick showing", async ({ page }) => {
    await openWorldMap(page);
    await expect(page.getByTestId("map-voice")).toHaveText(/^Want to visit /);
    const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    const serious = results.violations
      .filter((v) => v.impact === "serious" || v.impact === "critical")
      .map((v) => `${v.id} (${v.impact}): ${v.help}\n${v.nodes.map((n) => `    ${n.target.join(" ")}`).join("\n")}`);
    expect(serious).toEqual([]);
  });
});
