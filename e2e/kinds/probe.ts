import { expect, type Locator, type Page } from "@playwright/test";

/**
 * Helpers for the kind specs (`npm run e2e:kinds`, `playwright.kinds.config.ts`): they open items through the
 * kind probe, a route only the MATHLINGS_PROBE=1 build has (`shell/probe/ProbeView.tsx`; contract
 * `docs/curriculum/delivery/wave-1b.md` E23). Every Wave 1b package's spec builds on these.
 */

/** The tiers an item can be opened at. */
export type ProbeTier = "concrete" | "pictorial" | "abstract";
/** The states the probe opens an item in: just opened, as after one first-try miss, or with Newton's offer docked. */
export type ProbeState = "fresh" | "miss" | "offer";

/** One kind at one tier, with the items that stand for it (the probe's `window.__probeKinds`). */
export interface ProbeKindRow {
  kind: string;
  tier: ProbeTier;
  /** The kind's demonstration rung at this tier. */
  demo: string;
  /** Up to two more items along the kind's ladder. */
  more: string[];
}

/** Every shipped kind at every tier it is drawn at, read from the probe build's index (`/?probe`). */
export async function probeKinds(page: Page): Promise<ProbeKindRow[]> {
  await page.goto("/?probe");
  await expect(page.getByTestId("probe-index")).toBeVisible();
  const kinds = (await page.evaluate(() => window.__probeKinds)) as ProbeKindRow[] | undefined;
  if (!kinds || kinds.length === 0) throw new Error("window.__probeKinds is empty: is this the MATHLINGS_PROBE=1 build?");
  return kinds;
}

/**
 * Open item `id` at `tier` in `state`, in the play screen a child sees, and wait until it is up: the board at
 * the tier asked, Newton's hint after a miss, his offer docked for `offer`. Returns the item's answer key
 * (`player/kernel.ts` `answerKey`: a number, a choice "a" | "b" | "equal", or a spots card's index) so a spec
 * can play it.
 */
export async function openProbe(page: Page, id: string, tier: ProbeTier, state: ProbeState = "fresh"): Promise<number | string> {
  await page.goto(`/?probe=${encodeURIComponent(id)}&tier=${tier}&state=${state}`);
  const section = page.locator('section[aria-label="activity"]');
  await expect(section).toBeVisible();
  await expect(section).toHaveAttribute("data-cpa-level", tier);
  if (state === "miss") await expect(page.getByTestId("hint-panel")).toBeVisible();
  if (state === "offer") await expect(page.getByTestId("session-offer")).toBeVisible();
  const open = await page.evaluate(() => window.__probe);
  if (open?.id !== id || open.key === null) throw new Error(`the probe did not open ${id}: ${JSON.stringify(open)}`);
  return open.key;
}

/**
 * Tuck the guide's ask bubble away as a child would, if it is up: on a tall screen a tap on the bubble; on a
 * sideways phone, where the bubble lets presses through to the board (Wave 1b E19 a), a press on the board's own
 * ground, which tucks it and moves nothing.
 */
export async function tuckAsk(page: Page): Promise<void> {
  const bubble = page.getByTestId("guide-bubble");
  if (!(await bubble.isVisible())) return;
  const through = await bubble.evaluate((el) => getComputedStyle(el).pointerEvents === "none");
  if (through) await page.getByTestId("board").dispatchEvent("pointerdown", { pointerId: 1, pointerType: "touch", isPrimary: true });
  else await bubble.click();
  await expect(bubble).toBeHidden();
}

/** Press a control the way the project's device does: a tap on a touch screen, a click with a mouse. */
export async function press(page: Page, control: Locator): Promise<void> {
  const touch = await page.evaluate(() => navigator.maxTouchPoints > 0);
  if (touch) await control.tap();
  else await control.click();
}
