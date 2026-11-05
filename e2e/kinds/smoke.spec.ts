import { expect, type Page, test } from "@playwright/test";
import { openProbe, press, probeKinds, type ProbeKindRow, type ProbeTier, tuckAsk } from "./probe";

/**
 * The kind probe's smoke test (contract docs/curriculum/delivery/wave-1b.md E23, F6): one Wave 1a kind of each
 * family, opened on its demonstration rung through the probe and played to the celebration on the desktop, the
 * iPad and the phone, with a miss and with Newton's offer docked. The packages' own specs sit beside this one
 * (`e2e/kinds/<package>.spec.ts`).
 */

/** Type a number on the number-sentence pad (a board's abstract tier), then Done. */
async function typeOnSentencePad(page: Page, key: number | string): Promise<void> {
  for (const digit of String(key)) await press(page, page.getByTestId(`abstract-key-${digit}`));
  await press(page, page.getByTestId("abstract-done"));
}

/** Type a number on Quick Facts' pad, then Done. */
async function typeOnFactPad(page: Page, key: number | string): Promise<void> {
  for (const digit of String(key)) await press(page, page.getByTestId(`pad-${digit}`));
  await press(page, page.getByTestId("fact-done"));
}

/** Tap the choice that is the answer ("a", "b" or "equal"). */
async function choose(page: Page, key: number | string): Promise<void> {
  await press(page, page.getByTestId(`choose-${key}`));
}

/** Fill the board's cells from the keyboard (Tab to a free piece, Enter, Enter) until it holds the answer, then Done. */
async function fillCells(page: Page, key: number | string): Promise<void> {
  const filled = page.locator('[data-snap-id][aria-label*="filled"]');
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  for (let placed = await filled.count(); placed < Number(key); placed = await filled.count()) {
    let reached = false;
    for (let presses = 0; presses < 60 && !reached; presses += 1) {
      await page.keyboard.press("Tab");
      reached = await page.evaluate(() => {
        const el = document.activeElement;
        return el?.getAttribute("data-testid") === "entity-node" && (el.textContent ?? "").includes(", free");
      });
    }
    if (!reached) throw new Error("Tab never reached a free piece");
    await page.keyboard.press("Enter");
    await page.keyboard.press("Enter");
    await expect(filled).toHaveCount(placed + 1);
  }
  await press(page, page.getByRole("button", { name: /done/i }));
}

/** One Wave 1a kind per family, the tier it is played at here, and how its answer is given. */
const FAMILIES: { family: string; kind: string; tier: ProbeTier; play: (page: Page, key: number | string) => Promise<void> }[] = [
  { family: "ten frame", kind: "ten_frame_build:join", tier: "concrete", play: fillCells }, // Hop On the Log, on the log
  { family: "number line", kind: "number_line_jump:count_on_from", tier: "abstract", play: typeOnSentencePad }, // Start Here
  { family: "make ten", kind: "make_ten:hidden", tier: "abstract", play: typeOnSentencePad }, // Under the Leaf
  { family: "base ten", kind: "base_ten_compose:bundle", tier: "abstract", play: typeOnSentencePad }, // Bamboo Bundler
  { family: "balance", kind: "balance_equation:turnaround", tier: "abstract", play: typeOnSentencePad }, // Swap Sides
  { family: "compare", kind: "compare_quantity:numerals", tier: "concrete", play: choose }, // Number Showdown
  { family: "facts", kind: "fact_recall:within_5", tier: "abstract", play: typeOnFactPad }, // Five-Finger Facts
];

let kinds: ProbeKindRow[] = [];
test.beforeEach(async ({ page }) => {
  if (kinds.length === 0) kinds = await probeKinds(page);
});

/** The demonstration rung of a kind at a tier. */
function demoOf(kind: string, tier: ProbeTier): string {
  const row = kinds.find((k) => k.kind === kind && k.tier === tier);
  if (!row) throw new Error(`the probe lists no ${kind} at ${tier}`);
  return row.demo;
}

const celebration = (page: Page) => page.locator('[data-feedback="celebrating"]');

test.describe("the kind probe plays one Wave 1a kind of each family", () => {
  for (const f of FAMILIES) {
    test(`${f.family}: ${f.kind} at ${f.tier}, fresh, to the celebration`, async ({ page }) => {
      const key = await openProbe(page, demoOf(f.kind, f.tier), f.tier, "fresh");
      await expect(page.getByTestId("activity-back")).toBeVisible(); // the app's own frame around the board
      await tuckAsk(page);
      await f.play(page, key);
      await expect(celebration(page)).toBeVisible();
    });
  }

  test("after a miss Newton's hint is up, and the right answer is still celebrated", async ({ page }) => {
    const key = await openProbe(page, demoOf("fact_recall:within_5", "abstract"), "abstract", "miss");
    await press(page, page.getByTestId("hint-guide-button")); // tap Newton: his bubble tucks away, as a child does
    await expect(page.getByTestId("hint-panel")).toBeHidden();
    await typeOnFactPad(page, key);
    await expect(celebration(page)).toBeVisible();
  });

  test("Newton's offer is docked, and Keep playing leaves the item to play", async ({ page }) => {
    const key = await openProbe(page, demoOf("compare_quantity:numerals", "concrete"), "concrete", "offer");
    await expect(page.getByTestId("session-offer")).toContainText("for a bit?");
    await press(page, page.getByTestId("offer-stay"));
    await expect(page.getByTestId("session-offer")).toHaveCount(0);
    await tuckAsk(page);
    await choose(page, key);
    await expect(celebration(page)).toBeVisible();
  });
});
