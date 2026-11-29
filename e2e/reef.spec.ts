import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { openWorldMap } from "./helpers";

// The Coral Reef is the second open land: from the Jungle's globe to the World map, into the reef's page,
// and Shell Beach plays with Shelly in the reef's words, on the reef's painting, with no axe violation.
test.describe("the Coral Reef", () => {
  test("Shell Beach plays with Shelly on the reef's painting, axe-clean", async ({ page }) => {
    await openWorldMap(page);
    await page.getByRole("button", { name: "World map" }).first().click(); // the globe
    await page.getByTestId("land-reef").click(); // the open Coral Reef
    await expect(page.getByTestId("land-view")).toHaveAttribute("data-built", "true");
    await page.getByRole("button", { name: /^Shell Beach: Math/ }).click(); // Shelly's place
    await expect(page.getByTestId("board")).toBeVisible();
    await expect(page.getByTestId("land-backdrop")).toHaveAttribute("data-land", "reef"); // the reef's painting, not the jungle path
    await expect(page.getByTestId("story-ask")).toContainText("Click, clack!"); // Shelly's sound
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
    if (process.env.REEF_SHOT) await page.screenshot({ path: `${process.env.REEF_SHOT}-${test.info().project.name}.png` }); // a look for a person, on request
  });

  // Coral Garden: Clementine's story problems (the bar model of anemone rooms) and three schools to add (coral
  // ten-frames). The board is the garden's, every fish is a real button at least 56 px on screen, the right answer
  // placed from the keyboard reaches the celebration, and axe finds nothing.
  test("Coral Garden plays with Clementine from the keyboard to the celebration, axe-clean", async ({ page }) => {
    await openWorldMap(page);
    await page.getByRole("button", { name: "World map" }).first().click(); // the globe
    await page.getByTestId("land-reef").click(); // the open Coral Reef
    await page.getByRole("button", { name: /^Coral Garden: Math/ }).click(); // Clementine's place
    await expect(page.getByTestId("board")).toBeVisible();
    await expect(page.getByTestId("land-backdrop")).toHaveAttribute("data-land", "reef"); // the reef's painting
    await expect(page.getByTestId("story-ask")).toContainText("Bloop!"); // Clementine's sound
    await expect(page.getByTestId("dom-mirror")).toHaveAttribute("data-theme", "garden"); // the garden board
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
    if (process.env.GARDEN_SHOT) await page.screenshot({ path: `${process.env.GARDEN_SHOT}-${test.info().project.name}.png` }); // a look for a person, on request

    const pieces = page.getByTestId("entity-node");
    for (const piece of (await pieces.all()).slice(0, 3)) {
      const box = await piece.boundingBox();
      expect(Math.min(box?.width ?? 0, box?.height ?? 0)).toBeGreaterThanOrEqual(55.5); // a 56 px target on every screen
    }
    // The answer: every fish for three schools; for a story, the number the "?" room is missing.
    const bar = (await page.getByTestId("bar-model").count()) > 0;
    let key = await pieces.count();
    if (bar) {
      const whole = await roomNumber(page, "bar-whole");
      const [p0, p1] = [await roomNumber(page, "bar-part-0"), await roomNumber(page, "bar-part-1")];
      key = whole === undefined ? (p0 ?? 0) + (p1 ?? 0) : whole - (p0 ?? p1 ?? 0);
    }
    for (let i = 0; i < key; i++) {
      await pieces.nth(i).focus();
      await page.keyboard.press("Enter"); // pick up
      await page.keyboard.press("Enter"); // drop in the next open place
    }
    await page.getByTestId(bar ? "barmodel-done" : "addthree-done").click();
    await expect(page.getByTestId("board")).toHaveAttribute("data-celebrating", "true");
  });
});

/** The number in a garden room's accessible label ("the whole room, 8: empty"), or undefined for the "?" room. */
async function roomNumber(page: Page, id: string): Promise<number | undefined> {
  const label = (await page.getByTestId(`snap-${id}`).getAttribute("aria-label")) ?? "";
  const m = /room, (\d+)/.exec(label);
  return m ? Number(m[1]) : undefined;
}
