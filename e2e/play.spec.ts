import { expect, test } from "@playwright/test";
import {
  askedCount,
  completeActivityByKeyboard,
  placeByKeyboard,
  pressDoneByKeyboard,
  startNumberMeadow,
} from "./helpers";

test.describe("playing a ten-frame activity", () => {
  test("keyboard only: place every berry, press Done, reach the celebration", async ({ page }) => {
    await startNumberMeadow(page);
    await completeActivityByKeyboard(page);
    // The beat is held on screen (the flashcard fix) and the board is locked while it plays.
    await expect(page.getByTestId("board")).toHaveAttribute("data-celebrating", "true");
  });

  test("pointer: dragging one berry into a cell fills that cell", async ({ page }) => {
    await startNumberMeadow(page);
    const piece = page.locator('[data-testid="entity-node"]').first();
    const cell = page.locator("[data-snap-id]").first();
    const from = await piece.boundingBox();
    const to = await cell.boundingBox();
    if (!from || !to) throw new Error("piece or cell has no box");

    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 12 });
    await page.mouse.up();

    await expect(cell).toHaveAttribute("aria-label", /filled, 1 of 1/);
    await expect(page.locator('[data-snap-id][aria-label*="filled"]')).toHaveCount(1);
  });

  test("a wrong answer shows the hint panel and never solves it for the child", async ({ page }) => {
    await startNumberMeadow(page);
    const asked = await askedCount(page);
    // One berry too many (or one too few when the ask is already the full ten).
    const wrong = asked < 10 ? asked + 1 : asked - 1;
    await placeByKeyboard(page, wrong);
    await pressDoneByKeyboard(page);

    const hint = page.getByTestId("hint-panel");
    await expect(hint).toBeVisible();
    // The first miss is the lightest rung of the ladder, never the worked example.
    await expect(hint).toHaveAttribute("data-hint-step", "nudge");
    await expect(page.locator('[data-feedback="celebrating"]')).toHaveCount(0);
    // The child's attempt is left exactly as they made it.
    await expect(page.locator('[data-snap-id][aria-label*="filled"]')).toHaveCount(wrong);
    await expect(page.getByTestId("board")).not.toHaveAttribute("data-celebrating", "true");
  });
});
