// npm run check:fit: serve the fresh build and run the no-scrolling probe against it (e2e/fit-probe.mjs).
// Starts `vite preview` on 127.0.0.1:4173, waits until it answers, runs the probe over six phone sizes in both
// orientations, stops the server and exits with the probe's code (1 when any screen needs scrolling, is cut off,
// hides Done or has a station that cannot be tapped).
import { spawn } from "node:child_process"; // the preview server and the probe
import { setTimeout as sleep } from "node:timers/promises"; // polling pause
import { resolve } from "node:path"; // builds the path to vite's script from this file's folder

const URL = "http://127.0.0.1:4173"; // where the build is served
const viteBin = resolve(import.meta.dirname, "..", "..", "node_modules", "vite", "bin", "vite.js"); // vite's own entry script in this repo
// Run vite's script directly with this Node, with no shell and no npx in between: on Windows `kill()` on a
// shell-wrapped child stops only cmd.exe and leaves the server holding port 4173 for the next run.
const server = spawn(process.execPath, [viteBin, "preview", "--host", "127.0.0.1", "--port", "4173", "--strictPort"], { stdio: "ignore" }); // serve dist/
let up = false; // has the server answered yet
for (let i = 0; i < 60 && !up; i += 1) { // up to 30 s
  up = await fetch(URL).then((r) => r.ok, () => false); // does it answer
  if (!up) await sleep(500);
}
if (!up) { server.kill(); throw new Error(`vite preview never answered at ${URL}`); } // fail loudly
const probe = spawn(process.execPath, ["e2e/fit-probe.mjs", URL], { stdio: "inherit" }); // the measurement
const code = await new Promise((resolve) => probe.on("exit", resolve)); // its verdict
server.kill(); // stop the preview server
process.exit(code ?? 1);
