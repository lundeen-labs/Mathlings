/**
 * The learner simulation's own Vitest config (`npm run sim`): Node environment (fake IndexedDB, no DOM),
 * one forked process per mode and at most two at once (the container's four CPUs are shared; Vitest 4's
 * `maxWorkers` is the old `poolOptions.forks.maxForks`), hours of timeout, and a file server that may read
 * outside this checkout so `SIM_ROOT` can point at another one. Only `scripts/sim/*.sim.ts` run here; the
 * unit suite (`vite.config.ts`) never picks them up, and runs `scripts/sim/sim.test.ts` instead.
 */
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const HOURS = 4 * 60 * 60 * 1000;

export default defineConfig({
  root: fileURLToPath(new URL("../..", import.meta.url)),
  test: {
    include: ["scripts/sim/*.sim.ts"],
    environment: "node",
    pool: "forks",
    maxWorkers: 2,
    testTimeout: HOURS,
    hookTimeout: HOURS,
  },
  server: { fs: { strict: false } },
});
