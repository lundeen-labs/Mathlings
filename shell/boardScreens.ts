/**
 * The three screens that draw boards, loaded as one lazy chunk: the play screen, the first-launch warm-up
 * and free play. They share the Stage, the scene builders, the physics and the seven renderers, so one
 * chunk costs less than a chunk per screen plus the shared ones Rollup would cut between them (measured
 * 2026-11-04: Rollup's own cut gave five chunks and 2,922 B gzip more script in total), and the map's entry
 * holds none of it (`shell/entry.test.ts`).
 * `shell/App.tsx` reads each screen from here through `React.lazy`.
 */
export { default as PlayScreen } from "./PlayScreen";
export { default as PlacementView } from "../placement/PlacementView";
export { default as SandboxView } from "../sandbox/SandboxView";
