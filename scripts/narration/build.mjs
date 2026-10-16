// npm run narration:build: extract every spoken line, then render and pack the sprite.
//
// Rendering needs the Kokoro Python venv, which lives outside the repo
// (E:/tools/kokoro-venv by default; override with KOKORO_PYTHON) with kokoro,
// soundfile and a CUDA build of torch installed, and ffmpeg on PATH.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const venvPython =
  process.platform === "win32"
    ? "E:/tools/kokoro-venv/Scripts/python.exe"
    : "E:/tools/kokoro-venv/bin/python";
const python = process.env.KOKORO_PYTHON ?? venvPython;

function run(command, args) {
  const result = spawnSync(command, args, { cwd: root, stdio: "inherit" });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

if (!existsSync(python)) {
  console.error(`Kokoro Python not found at ${python}. Set KOKORO_PYTHON to the venv interpreter.`);
  process.exit(1);
}

run(process.execPath, ["scripts/narration/export-lines.mjs"]);
run(python, ["-I", "scripts/narration/render.py", ...process.argv.slice(2)]);
