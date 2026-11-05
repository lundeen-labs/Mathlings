/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

/**
 * True only in the kind probe build (MATHLINGS_PROBE=1, `vite.config.ts` `define`); the constant false in the
 * shipped build, so the `?probe` route in `src/main.tsx` is dropped from it. Only `src/main.tsx` may read it
 * (`shell/entry.test.ts`): `scripts/narration/export-lines.mjs` loads app modules through Vite with no
 * `define`, where the name does not exist.
 */
declare const __PROBE__: boolean;
