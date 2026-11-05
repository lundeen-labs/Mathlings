import { defineConfig } from "@playwright/test";
import main, { KIND_SPECS } from "./playwright.config";

/**
 * `npm run e2e:kinds`: the kind specs in `e2e/kinds/` (one per Wave 1b package, and a smoke spec), played
 * through the kind probe (contract `docs/curriculum/delivery/wave-1b.md` E23, F6) on the main suite's three
 * projects and settings. The web server builds the probe (MATHLINGS_PROBE=1, into `dist-probe/`) and serves
 * it on this worktree's own PROBE_PORT, which is required, so a run never takes the machine-wide port 4173 or
 * reaches another worktree's server. The main suite (`playwright.config.ts`) leaves these specs out.
 */
const PORT = process.env.PROBE_PORT ?? "";
if (!/^\d{2,5}$/.test(PORT)) {
  throw new Error("npm run e2e:kinds needs PROBE_PORT, your worktree's own port (F 4330, Q1-Q4 4331-4334, INT 4335): PROBE_PORT=4330 npm run e2e:kinds");
}
const ORIGIN = `http://127.0.0.1:${PORT}`;

export default defineConfig({
  ...main,
  testDir: "e2e/kinds",
  use: { ...main.use, baseURL: ORIGIN },
  webServer: {
    command: `npx vite build && npx vite preview --host 127.0.0.1 --port ${PORT} --strictPort`,
    env: { MATHLINGS_PROBE: "1" }, // vite.config.ts: compile the ?probe route, write and serve dist-probe/
    url: ORIGIN,
    reuseExistingServer: false,
    timeout: 180_000,
  },
  // The same three projects, without the rule that keeps these specs out of the main suite.
  projects: (main.projects ?? []).map((project) => ({
    ...project,
    testIgnore: [project.testIgnore ?? []].flat().filter((pattern) => pattern !== KIND_SPECS),
  })),
});
