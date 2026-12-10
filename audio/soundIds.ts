/** The soundscapes: the World map's own theme and the 14 lands of world/graph.ts (agreement.test.ts checks the ids). */
export const SOUND_LANDS = [
  "world", "jungle", "reef", "sky", "desert", "mountains", "savanna", "polar", "space",
  "waterfall", "orchard", "town", "grove", "canyon", "wetlands",
] as const;
export type SoundLandId = (typeof SOUND_LANDS)[number];

/** Every sound effect the game asks for (docs/plans/specs/audio-music-sfx.md section 1.7). */
export const SFX_EVENTS = [
  "tap", "page", "travel", "pickup", "snap", "return", "correct", "tryAgain", "celebrate", "reward", "guide",
] as const;
export type SfxEvent = (typeof SFX_EVENTS)[number];

/** The two pre-rendered musical cues each land has (MUSIC renders them, effects play them). */
export const CUES = ["celebrate", "reward"] as const;
export type CueId = (typeof CUES)[number];
