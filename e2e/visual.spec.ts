import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";
import { openWorldMap, startNumberMeadow } from "./helpers";

// Baselines are per project and platform (see snapshotPathTemplate in playwright.config.ts).
// Animations are disabled by the config; reducedMotion is on, so the map's islands hold still and
// every jungle character holds a still pose. The stylesheet below opens every eye (blinks continue
// under reduced motion, as the spec asks), so a snapshot never catches a lid mid-blink.
const STILL = fileURLToPath(new URL("./visual-still.css", import.meta.url));

test.describe("visual snapshots", () => {
  test("world map", async ({ page }) => {
    await openWorldMap(page);
    await expect(page.locator('[data-testid="character"][data-loading]')).toHaveCount(0);
    await expect(page).toHaveScreenshot("world-map.png", { fullPage: true, stylePath: STILL });
  });

  test("a started activity", async ({ page }) => {
    await startNumberMeadow(page);
    // Every animal's drawing has arrived, and the guide has finished the welcome and the first
    // item's demonstration (2 s + 3 s) and is resting, so the picture is the board itself.
    await expect(page.locator('[data-testid="character"][data-loading]')).toHaveCount(0);
    await expect(page.getByRole("region", { name: "activity" })).toHaveAttribute("data-guide-state", "idle", {
      timeout: 10_000,
    });
    await expect(page.getByTestId("demo-ghost")).toHaveCount(0);
    await expect(page).toHaveScreenshot("activity.png", { fullPage: true, stylePath: STILL });
  });
});
