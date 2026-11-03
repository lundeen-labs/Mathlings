// npm run gates: every local gate, in order, stopping at the first that fails. There is no CI
// (GitHub is version control only), so this is what runs before a push.
// `npm run gates -- --keep-going` runs every gate even after a failure, then exits non-zero if any failed.
//
//   1. npm run verify   typecheck, unit tests, lint, knip, build, bundle budget
//   2. npm run e2e      Playwright + axe against the production build, one worker
//                       (e2e/visual.spec.ts only with MATHLINGS_VISUAL=1: its baselines are
//                       rendered in the pinned Playwright docker image on Tyler's machine)
//   3. npm run lhci     Lighthouse against dist/
//
// Godot's GUT suite is not here: it needs a Godot 4.7.2 binary (bash godot/tools/verify.sh --tests-only).
//
// Environment:
//   MATHLINGS_VISUAL=1          also run the pixel-snapshot spec.
//   MATHLINGS_BROWSER_SHIM=dir  the Playwright browsers folder for step 2 (becomes PLAYWRIGHT_BROWSERS_PATH).
//                               Playwright 1.58.1 wants chromium-1208; a container that only has a newer
//                               build gets a folder of symlinks named for 1208 (see docs/curriculum/delivery).
//                               Default: DEFAULT_SHIM below, used only when that folder exists, so a machine
//                               without it keeps Playwright's own browsers. Set it empty to never use a shim.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const npm = process.platform === "win32" ? "npm.cmd" : "npm";

/** The browser shim of the Linux agent container (chromium-1208 names pointing at the installed 1243 build). */
const DEFAULT_SHIM = "/tmp/claude-0/-home-user/d53321a8-e776-591a-ac22-419bc8effcae/scratchpad/pwb";

/** The browsers folder to give Playwright, or null to leave the environment as it is. */
function browserShim() {
  const chosen = process.env.MATHLINGS_BROWSER_SHIM;
  if (chosen !== undefined) return chosen === "" ? null : chosen; // an explicit choice wins, even a missing folder
  return existsSync(DEFAULT_SHIM) ? DEFAULT_SHIM : null;
}

const keepGoing = process.argv.includes("--keep-going");
const failed = [];

/** Run one npm script in the repo root, streaming its output; stop every gate if it fails (unless --keep-going). */
function gate(name, args, env = process.env) {
  console.log(`\n=== gate: ${name} (npm ${args.join(" ")}) ===`);
  const started = Date.now();
  const result = spawnSync(npm, args, { cwd: root, stdio: "inherit", env, shell: process.platform === "win32" });
  const seconds = ((Date.now() - started) / 1000).toFixed(0);
  if (result.status === 0) {
    console.log(`=== gate passed: ${name} (${seconds} s) ===`);
    return;
  }
  console.error(`\n=== gate failed: ${name} (${seconds} s) ===`);
  failed.push(name);
  if (!keepGoing) process.exit(result.status ?? 1);
}

const shim = browserShim();
const e2eEnv = shim ? { ...process.env, PLAYWRIGHT_BROWSERS_PATH: shim } : process.env;
const e2eArgs = ["run", "e2e", "--", "--workers=1"];
if (process.env.MATHLINGS_VISUAL !== "1") e2eArgs.push("--grep-invert", "visual\\.spec\\.ts");

gate("verify", ["run", "verify"]);
gate(`e2e${shim ? ` (browsers: ${shim})` : ""}${process.env.MATHLINGS_VISUAL === "1" ? "" : ", visual excluded"}`, e2eArgs, e2eEnv);
gate("lighthouse", ["run", "lhci"]);
if (failed.length > 0) {
  console.error(`\nGates failed: ${failed.join(", ")}.`);
  process.exit(1);
}
console.log("\nAll gates passed.");
