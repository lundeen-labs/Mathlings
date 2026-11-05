/**
 * Curriculum wave 0 and 1a in the real built app (docs/curriculum/architecture.md §5.3 exit checks):
 * every Jungle place is open on a fresh profile, Newton's pick glows on exactly one place, the map shows
 * no counter or progress number, and Hammock Hollow (opened with wave 1a) serves one of its own
 * activities with Zen's backdrop.
 */
import { expect, test } from "@playwright/test";
import { openWorldMap } from "./helpers"; // opens the Jungle map on a fresh profile

const JUNGLE_PLACES = ["number_meadow", "hammock_hollow", "fact_forest", "place_valley", "balance_bay"]; // the five live stations, path order

test("every place is open, one glows as Newton's pick, and no station card shows a counter", async ({ page }) => { // test: places open, one pick, no counters
  await openWorldMap(page); // a fresh profile on the Jungle map
  for (const id of JUNGLE_PLACES) await expect(page.getByTestId(`region-${id}`)).not.toHaveAttribute("aria-disabled", "true"); // every station tappable
  await expect(page.getByTestId("newtons-pick")).toHaveCount(1); // one suggestion ring
  await expect(page.locator("[data-picked='true']")).toHaveAttribute("data-testid", "region-number_meadow"); // counting first on a fresh profile
  for (const card of await page.getByTestId(/^topic-/).all()) expect(await card.innerText()).not.toMatch(/\d+\s*\/\s*\d+|\b0\d\b|%/); // no "0/3", "01" or percentages
});

test("Hammock Hollow serves one of its own activities in Zen's hollow", async ({ page }) => { // test: Hammock Hollow serves its own activity
  const hollowLoaded = page.waitForResponse((r) => /sprites\/jungle\/hollow_01\.webp$/.test(r.url()) && r.ok()); // the painting arrives
  await openWorldMap(page); // the Jungle map
  await page.getByTestId("region-hammock_hollow").click(); // Zen's place
  await hollowLoaded; // the hollow's painting was fetched and served
  await expect(page.getByTestId("story-ask")).toBeVisible(); // an activity opened
  const ask = await page.getByTestId("story-ask").innerText(); // what Zen asks
  expect(ask.length).toBeGreaterThan(10); // a real ask
  await expect(page.getByTestId("jungle-backdrop").first()).toHaveAttribute("data-variant", "hollow"); // the hollow backdrop behind it (a living painting, drawn on a canvas)
  expect(ask).toMatch(/^Mmm, slowly/); // said in Zen's calm voice
});
