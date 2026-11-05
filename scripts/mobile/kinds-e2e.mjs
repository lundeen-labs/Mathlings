// npm run e2e:kinds: the kind specs in e2e/kinds/ (playwright.kinds.config.ts), played through the kind probe on
// the main suite's three projects (contract docs/curriculum/delivery/wave-1b.md E23). PROBE_PORT is required,
// with no default, and checked here before Playwright starts, so a missing port fails at once with a clear
// message; the config's web server builds the probe into dist-probe/ and serves it on that port. Arguments after
// `--` go to Playwright (`npm run e2e:kinds -- e2e/kinds/smoke.spec.ts --workers=1`).
import { spawn } from "node:child_process"; // Playwright's test runner
import { resolve } from "node:path"; // builds the path to Playwright's CLI from this file's folder

const PORT = process.env.PROBE_PORT ?? "";
if (!/^\d{2,5}$/.test(PORT)) {
  console.error("npm run e2e:kinds needs PROBE_PORT, your worktree's own port (F 4330, Q1-Q4 4331-4334, INT 4335): PROBE_PORT=4330 npm run e2e:kinds");
  process.exit(2);
}
const cli = resolve(import.meta.dirname, "..", "..", "node_modules", "@playwright", "test", "cli.js"); // the runner `npx playwright` starts
const run = spawn(process.execPath, [cli, "test", "--config", "playwright.kinds.config.ts", ...process.argv.slice(2)], { stdio: "inherit" });
run.on("exit", (code) => process.exit(code ?? 1));
