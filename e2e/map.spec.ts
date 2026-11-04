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

/**
 * Runs in the page: every chip on screen at most two lines, 16-20 px, on screen, clear of every other chip
 * and of every other station, its subject pill uncovered; and every station's tap centre landing on that
 * station. Self-contained, since Playwright sends it to the browser as source.
 */
function chipReport(): { problems: string[]; missedTaps: string[]; shown: string[]; pick: string | null } {
  type Box = { x0: number; y0: number; x1: number; y1: number };
  const box = (el: Element): Box => {
    const r = el.getBoundingClientRect();
    return { x0: r.left, y0: r.top, x1: r.right, y1: r.bottom };
  };
  const meet = (a: Box, b: Box) => Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 0.5 && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 0.5;
  const stations = [...document.querySelectorAll<HTMLElement>('[data-testid^="region-"]')].map((el) => ({ id: el.dataset.testid?.slice(7) ?? "", el }));
  const topic = (id: string) => document.querySelector(`[data-testid="topic-${id}"]`) as HTMLElement;
  const shown = stations.filter((s) => getComputedStyle(topic(s.id)).visibility !== "hidden");
  const problems: string[] = [];
  for (const s of shown) {
    const chip = topic(s.id);
    const style = getComputedStyle(chip);
    const lines = Math.round((chip.clientHeight - Number.parseFloat(style.paddingTop) - Number.parseFloat(style.paddingBottom)) / Number.parseFloat(style.lineHeight));
    if (lines > 2) problems.push(`${s.id}: ${lines} lines`);
    const font = Number.parseFloat(style.fontSize);
    if (font < 16 || font > 20) problems.push(`${s.id}: ${font} px`);
    const b = box(chip);
    if (b.x0 < 0 || b.x1 > innerWidth || b.y0 < 0) problems.push(`${s.id}: off the screen`);
    for (const o of shown) if (o.id > s.id && meet(b, box(topic(o.id)))) problems.push(`${s.id} chip over ${o.id} chip`);
    for (const o of stations) if (meet(b, box(o.el))) problems.push(`${s.id} chip over ${o.id} guide`); // the button's own box is its guide, its own included
    const pill = (document.querySelector(`[data-testid="subject-${s.id}"]`) as Element).getBoundingClientRect();
    const hit = document.elementFromPoint(pill.left + pill.width / 2, pill.top + pill.height / 2);
    if (!s.el.contains(hit)) problems.push(`${s.id} pill covered by ${hit?.closest("[data-testid]")?.getAttribute("data-testid") ?? hit?.tagName}`);
  }
  const missedTaps: string[] = [];
  for (const s of stations) {
    const r = s.el.getBoundingClientRect();
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    const owner = hit?.closest('[data-testid^="region-"]')?.getAttribute("data-testid")?.slice(7);
    if (owner !== s.id) missedTaps.push(`${s.id} tap centre hits ${owner ?? hit?.closest("[data-testid]")?.getAttribute("data-testid") ?? hit?.tagName}`);
  }
  const pick = document.querySelector('[data-testid="world-map"]')?.getAttribute("data-suggested") ?? null;
  return { problems, missedTaps, shown: shown.map((s) => s.id), pick };
}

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
      // "Adding to 20" names a topic, not a count: drop the chips and their never-seen rulers.
      for (const topic of copy.querySelectorAll('[data-testid^="topic-"], [data-chip-ruler]')) topic.remove();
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
    const report = await page.evaluate(chipReport);
    expect(report.problems).toEqual([]);
    expect(report.shown).toContain(report.pick); // the pick's station is where Newton stands at load, so its chip shows
  });

  test("on every tablet and laptop size every chip shows, clear, at rest (Seesaw River's included)", async ({ page }) => {
    await openWorldMap(page); // each project starts at its own size and resizes through the list
    await page.waitForTimeout(1200); // the stations finish sliding in
    const sizes = [
      [1024, 768], // iPad, sideways
      [1112, 834], // iPad Air 10.5, sideways
      [1180, 820], // iPad Air, sideways
      [1280, 800], // laptop
      [1366, 1024], // iPad Pro 12.9, sideways
      [768, 1024], // iPad, upright
      [820, 1180], // iPad Air, upright
      [1024, 1366], // iPad Pro 12.9, upright
    ] as const;
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height });
      const size = `${width}x${height}`;
      // The map measures the new screen and places the chips again over the next few frames: the layout it
      // settles on has every chip shown and clear, with nothing over anything (a lasting fault never settles).
      await expect
        .poll(
          async () => {
            const unsettled = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('[data-testid^="chip-"]')].filter((c) => c.dataset.shown !== "true" || c.dataset.clear !== "true").map((c) => c.dataset.testid));
            const report = await page.evaluate(chipReport);
            return { unsettled, problems: report.problems, shown: report.shown.length };
          },
          { message: size },
        )
        .toEqual({ unsettled: [], problems: [], shown: REGIONS.length });
    }
  });

  test("focusing any station never puts a chip over another place or its tap target, on the crowded sideways phone too", async ({ page }) => {
    await openWorldMap(page); // on the phone a focused chip with no clear spot is placed on its own, or stays hidden
    await page.waitForTimeout(1200); // the stations finish sliding in
    for (const region of REGIONS) {
      await page.getByTestId(`region-${region.id}`).focus();
      await page.waitForTimeout(100); // the focused chip is placed
      const report = await page.evaluate(chipReport);
      expect(report.problems, `focused ${region.id}`).toEqual([]);
      expect(report.missedTaps, `focused ${region.id}`).toEqual([]); // every station's tap centre still lands on that station
    }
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
