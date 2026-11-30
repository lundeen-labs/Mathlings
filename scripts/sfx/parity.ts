/**
 * Checks that what a child hears is what the tests measured: every effect of every land (plain and calm) and all 67
 * stings are played through Chromium's real Web Audio (an OfflineAudioContext, via playRecipe) and compared with the
 * reference renderer (renderRecipe) that audio/sfx's tests and levels use. Reports the waveform correlation and the
 * difference in momentary loudness, and fails on any error, a correlation under 0.95 or a difference over 0.25 LU.
 *
 * Measured 2026-11-30 (Chromium 1243): 262 cases, no errors, median correlation 1.00000 (worst 0.986, a sting with a
 * glide), loudness within 0.005 LU. Before osc.frequency.value was preset (synth.ts), an oscillator starting between
 * Chromium's 128-frame render quanta began at a different phase (inaudible under the 3 ms attack, but caught here).
 *
 * Run:  npx tsx scripts/sfx/parity.ts      (needs the Playwright Chromium; nothing is written to the repository)
 */
import { chromium } from "@playwright/test";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";
import type { ParityRow } from "./parityPage";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");


const bundled = await build({
  configFile: false,
  root: ROOT,
  logLevel: "warn",
  build: { write: false, minify: false, lib: { entry: join(ROOT, "scripts/sfx/parityPage.ts"), formats: ["iife"], name: "Parity", fileName: () => "parity.js" } },
});
const output = (Array.isArray(bundled) ? bundled[0] : bundled) as { output: { type: string; code?: string }[] };
const code = output.output.find((o) => o.type === "chunk")?.code ?? "";

const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent("<html><body>parity</body></html>");
await page.addScriptTag({ content: code });
const rows = (await page.evaluate(() => (window as unknown as { runParity: () => Promise<ParityRow[]> }).runParity())) as ParityRow[];
await browser.close();

const errors = rows.filter((r) => r.err);
const worstCorr = [...rows].sort((a, b) => a.corr - b.corr)[0];
const worstLu = [...rows].sort((a, b) => Math.abs(b.dLu) - Math.abs(a.dLu))[0];
const corrs = rows.map((r) => r.corr).sort((a, b) => a - b);
console.log(`sfx parity: ${rows.length} cases, ${errors.length} errors; median correlation ${corrs[Math.floor(corrs.length / 2)].toFixed(5)}`);
console.log(`  worst correlation ${worstCorr.corr.toFixed(4)} (${worstCorr.id}); largest loudness difference ${worstLu.dLu.toFixed(3)} LU (${worstLu.id})`);
for (const e of errors.slice(0, 5)) console.log(`  error ${e.id}: ${e.err}`);
if (errors.length > 0 || worstCorr.corr < 0.95 || Math.abs(worstLu.dLu) > 0.25) process.exit(1);
