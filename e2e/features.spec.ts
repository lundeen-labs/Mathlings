import { expect, test } from "@playwright/test";
import { openWarmUp, openWorldMap, passGate, placeByKeyboard } from "./helpers";

test.describe("first launch warm-up", () => {
  test("skipping it lands on the map, and it does not come back on the next launch", async ({ page }) => {
    await openWorldMap(page);
    await page.reload();
    await expect(page.getByTestId("world-map")).toBeVisible();
    await expect(page.getByTestId("placement")).toHaveCount(0);
  });

  test("it shows no score and no timer, only a board and a way out", async ({ page }) => {
    await openWarmUp(page);
    await page.getByTestId("placement-start").click();
    await expect(page.getByTestId("placement-board")).toBeVisible();
    await expect(page.getByTestId("placement-skip")).toBeVisible();
    await expect(page.locator("body")).not.toContainText(/score|seconds|timer|points/i);
  });
});

test.describe("free play", () => {
  test("placing berries updates the live count, and Clear empties the board", async ({ page }) => {
    await openWorldMap(page);
    await page.getByTestId("open-sandbox").click();
    await page.getByTestId("sandbox-pick-ten_frame").click();
    const caption = page.getByTestId("sandbox-caption");
    await expect(caption).toBeVisible();
    const before = await caption.innerText();

    await placeByKeyboard(page, 2);
    await expect(caption).not.toHaveText(before);
    await expect(caption).toContainText("2");

    await page.getByTestId("sandbox-clear").click();
    await expect(caption).toHaveText(before);
    await expect(page.locator('[data-snap-id][aria-label*="filled"]')).toHaveCount(0);
  });

  test("free play never offers a Done button, so nothing is graded", async ({ page }) => {
    await openWorldMap(page);
    await page.getByTestId("open-sandbox").click();
    await page.getByTestId("sandbox-pick-make_ten").click();
    await expect(page.getByTestId("sandbox")).toBeVisible();
    await expect(page.getByRole("button", { name: /done/i })).toHaveCount(0);
  });
});

test.describe("play-together cards", () => {
  test("the grown-ups hub shows one card per region", async ({ page }) => {
    await openWorldMap(page);
    await passGate(page);
    const cards = page.getByTestId("coplay");
    await expect(cards).toBeVisible();
    for (const region of ["Number Meadow", "Fact Forest", "Place Valley", "Balance Bay"]) {
      await expect(cards).toContainText(region);
    }
  });
});
