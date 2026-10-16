import { expect, test, type Page } from "@playwright/test";
import { openWorldMap } from "./helpers";

// The rest of the suite runs under reduced motion, where every physics motion is already at its
// end. These tests turn motion ON so the fixed-step world actually flies, bounces and settles.
test.use({ contextOptions: { reducedMotion: "no-preference" } });

/**
 * Count the physics world's requestAnimationFrame calls, so a test can see its frame loop stop when
 * nothing moves. Only the physics step counts (its callback is the one that drains the world's
 * `landings`): the jungle animals on screen breathe on their own shared clock, the spec's endless
 * 2-second idle breath, which rightly keeps asking for frames while an animal is shown.
 */
async function countFrames(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const w = window as unknown as { __frames: number; requestAnimationFrame: typeof requestAnimationFrame };
    const original = w.requestAnimationFrame.bind(window);
    w.__frames = 0;
    w.requestAnimationFrame = (cb) => {
      if (String(cb).includes("landings")) w.__frames += 1;
      return original(cb);
    };
  });
}

/** Frames requested over `ms` of idle time. */
async function framesOver(page: Page, ms: number): Promise<number> {
  const before = await page.evaluate(() => (window as unknown as { __frames: number }).__frames);
  await page.waitForTimeout(ms);
  return (await page.evaluate(() => (window as unknown as { __frames: number }).__frames)) - before;
}

test.describe("physics with motion on", () => {
  test("a dragged berry falls into its cell, settles exactly on it, and the frame loop stops", async ({ page }) => {
    await countFrames(page);
    await openWorldMap(page);
    // Newton walks to a hovered station, so the region is opened from the keyboard rather than clicked.
    await page.getByTestId("region-number_meadow").press("Enter");
    await expect(page.getByTestId("board")).toBeVisible();
    // With motion on the screen slides in; aim the drag once it has arrived.
    await page.getByTestId("screen").evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));

    const piece = page.getByTestId("entity-node").first();
    const cell = page.locator("[data-snap-id]").first();
    const from = await piece.boundingBox();
    const to = await cell.boundingBox();
    if (!from || !to) throw new Error("piece or cell has no box");
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    // Release a little above the cell: the berry falls the rest of the way.
    await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2 - 30, { steps: 12 });
    await page.mouse.up();

    // The scene (and so the screen-reader label) changes at once.
    await expect(cell).toHaveAttribute("aria-label", /filled, 1 of 1/);
    // The drawing lands, bounces once and comes to rest exactly centred on the cell.
    await expect
      .poll(async () => {
        const p = await piece.boundingBox();
        const c = await cell.boundingBox();
        if (!p || !c) return Number.POSITIVE_INFINITY;
        return Math.hypot(p.x + p.width / 2 - (c.x + c.width / 2), p.y + p.height / 2 - (c.y + c.height / 2));
      })
      .toBeLessThan(0.5);
    // The counter really sees the physics loop: the fall and bounce took frames.
    expect(await page.evaluate(() => (window as unknown as { __frames: number }).__frames)).toBeGreaterThan(0);
    // Asleep: once the landing puff has faded the board asks for no frames while nothing moves.
    await expect.poll(() => framesOver(page, 500), { timeout: 8000 }).toBe(0);
  });

  test("a seesaw loaded past its end stop in a rush rests on the stop and stops asking for frames", async ({ page }) => {
    await countFrames(page);
    await openWorldMap(page);
    await page.getByTestId("open-sandbox").click();
    await page.getByTestId("sandbox-pick-balance").click();
    // Six right-hand stones tapped as fast as possible, so they land while the beam is still swinging.
    const right = page.getByTestId("entity-node").filter({ hasText: /on the right/ });
    for (let i = 0; i < 6; i++) await right.nth(i).click();
    await expect(page.getByTestId("sandbox-caption")).toContainText("right 6");
    await expect(page.getByTestId("sandbox-beam")).toHaveAttribute("data-angle", "15");
    await expect.poll(() => page.getByTestId("sandbox-beam").getAttribute("transform")).toBe("rotate(15.000 180 96)");
    expect(await page.evaluate(() => (window as unknown as { __frames: number }).__frames)).toBeGreaterThan(0);
    // Before the resting-contact fix the beam rattled on the stop forever at 60 frames a second.
    await expect.poll(() => framesOver(page, 500), { timeout: 8000 }).toBe(0);
  });
});
