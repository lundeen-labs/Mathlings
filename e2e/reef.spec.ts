import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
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
});
