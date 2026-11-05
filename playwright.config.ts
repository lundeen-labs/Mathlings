import { defineConfig } from "@playwright/test";

// The one address the built app is served from. Pinned (and strict) so the privacy spec can
// compare every request's origin against it and a port clash fails loudly instead of drifting.
const PORT = 4173;
const ORIGIN = `http://127.0.0.1:${PORT}`;

/**
 * The kind specs (`e2e/kinds/`) play items through the kind probe, which only the MATHLINGS_PROBE=1 build has:
 * `npm run e2e:kinds` runs them (`playwright.kinds.config.ts`), and this suite, on the shipped build, never
 * does. In every project: a project's own `testIgnore` replaces a top-level one.
 */
export const KIND_SPECS = /kinds\//;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  // Baselines are per project AND per platform: Windows and Linux rasterise text differently.
  snapshotPathTemplate: "{snapshotDir}/{testFileDir}/{testFileName}-snapshots/{arg}-{projectName}-{platform}{ext}",
  expect: {
    toHaveScreenshot: { animations: "disabled", maxDiffPixelRatio: 0.002 },
  },
  use: {
    baseURL: ORIGIN,
    // Determinism: no motion, one locale, one clock zone, one colour scheme.
    contextOptions: { reducedMotion: "reduce" },
    locale: "en-US",
    timezoneId: "UTC",
    colorScheme: "light",
    // No service worker by default: it only adds caching state between steps. The privacy spec opts back in.
    serviceWorkers: "block",
    trace: "retain-on-failure",
  },
  // Build first, then serve the production bundle: the e2e suite tests what ships (CSP included).
  webServer: {
    command: `npx vite build && npx vite preview --host 127.0.0.1 --port ${PORT} --strictPort`,
    url: ORIGIN,
    reuseExistingServer: false,
    timeout: 180_000,
  },
  projects: [
    {
      name: "desktop-chromium",
      testIgnore: [KIND_SPECS],
      use: { browserName: "chromium", viewport: { width: 1280, height: 800 } },
    },
    {
      // An iPad held sideways (1180 x 820 CSS px), driven with touch on Chromium.
      name: "ipad-landscape",
      testIgnore: [KIND_SPECS],
      use: {
        browserName: "chromium",
        viewport: { width: 1180, height: 820 },
        hasTouch: true,
        deviceScaleFactor: 1,
      },
    },
    {
      // The mobile companion's smallest device: an iPhone SE held sideways (667 x 375 CSS px), touch.
      // Pixel baselines for this size do not exist yet, so the visual spec is left out here.
      name: "phone-landscape",
      testIgnore: [/visual\.spec\.ts/, KIND_SPECS],
      use: {
        browserName: "chromium",
        viewport: { width: 667, height: 375 },
        hasTouch: true,
        isMobile: true,
        deviceScaleFactor: 2,
      },
    },
  ],
});
