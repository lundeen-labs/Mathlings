/**
 * The sound effects (SFX's package, docs/plans/specs/audio-music-sfx.md section 6.2): the lazy module the sound
 * engine (audio/soundEngine.ts) loads on the first tap. `sfxFor` turns an event and its context into a Recipe (plain
 * data, pure), `playRecipe` plays one with Web Audio, `SFX_PALETTES` is every land's palette. The reference
 * renderer lives in audio/sfx/render.ts, outside this chunk. Nothing here has been heard: Tyler must listen
 * (spec section 4.4).
 */
export { sfxFor } from "./recipes";
export { playRecipe } from "./synth";
export { SFX_PALETTES } from "./palettes";
