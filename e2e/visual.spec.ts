import { expect, test } from "@playwright/test";
import { openWorldMap, startNumberMeadow } from "./helpers";

// Baselines are per project and platform (see snapshotPathTemplate in playwright.config.ts).
// Animations are disabled by the config; reducedMotion is on, so the map's islands hold still.
test.describe("visual snapshots", () => {
  test("world map", async ({ page }) => {
    await openWorldMap(page);
    await expect(page).toHaveScreenshot("world-map.png", { fullPage: true });
  });

  test("a started activity", async ({ page }) => {
    await startNumberMeadow(page);
    await expect(page).toHaveScreenshot("activity.png", { fullPage: true });
  });
});
