// npm run check:kinds: build the kind probe (MATHLINGS_PROBE=1, into dist-probe/), serve it on this worktree's
// own PROBE_PORT, and run the kind matrix against it (e2e/kinds-probe.mjs; contract
// docs/curriculum/delivery/wave-1b.md E23). PROBE_PORT is required, with no default, so two worktrees never
// measure each other's build and nothing here takes the machine-wide port 4173. Arguments after `--` go to the
// probe (`npm run check:kinds -- --kinds=ten_frame_build:join,make_ten:hidden`). Exits with the probe's code (1
// when a screen fails in a way e2e/kinds-offenders.json does not list, or a listed failure is gone).
import { spawn, spawnSync } from "node:child_process"; // the build, the preview server and the probe
import { setTimeout as sleep } from "node:timers/promises"; // polling pause
import { resolve } from "node:path"; // builds the path to vite's script from this file's folder

const PORT = process.env.PROBE_PORT ?? "";
if (!/^\d{2,5}$/.test(PORT)) {
  console.error("npm run check:kinds needs PROBE_PORT, your worktree's own port (F 4330, Q1-Q4 4331-4334, INT 4335): PROBE_PORT=4330 npm run check:kinds");
  process.exit(2);
}
const URL = `http://127.0.0.1:${PORT}`; // where the probe build is served
const env = { ...process.env, MATHLINGS_PROBE: "1" }; // vite.config.ts: compile the ?probe route, write dist-probe/
const viteBin = resolve(import.meta.dirname, "..", "..", "node_modules", "vite", "bin", "vite.js"); // vite's own entry script in this repo

if (await fetch(URL).then(() => true, () => false)) {
  console.error(`${URL} already answers: another server holds PROBE_PORT ${PORT}. Stop it, or pick your worktree's own port.`);
  process.exit(2);
}
const built = spawnSync(process.execPath, [viteBin, "build"], { env, stdio: ["ignore", "ignore", "inherit"] }); // the probe build, quietly
if (built.status !== 0) process.exit(built.status ?? 1);

// Run vite's script directly with this Node, with no shell and no npx in between, so kill() stops the server itself.
const server = spawn(process.execPath, [viteBin, "preview", "--host", "127.0.0.1", "--port", PORT, "--strictPort"], { env, stdio: "ignore" });
let exited = false;
server.on("exit", () => {
  exited = true;
});
let up = false; // has the server answered yet
for (let i = 0; i < 60 && !up && !exited; i += 1) { // up to 30 s
  up = await fetch(URL).then((r) => r.ok, () => false);
  if (!up) await sleep(500);
}
if (!up) {
  server.kill();
  throw new Error(`vite preview of dist-probe/ never answered at ${URL}`);
}
const probe = spawn(process.execPath, ["e2e/kinds-probe.mjs", URL, ...process.argv.slice(2)], { stdio: "inherit" }); // the measurement
const code = await new Promise((done) => probe.on("exit", done)); // its verdict
server.kill(); // stop the preview server
process.exit(code ?? 1);
