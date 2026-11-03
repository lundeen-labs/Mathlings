/**
 * The jungle character system: ten vector-rig animals from Tyler's BrainBuddies spec, each playing
 * the spec's animation states at the spec's durations, and a director that picks the state from
 * what the child does. See `docs/plans/2026-10-16-jungle-revamp.md`.
 */

export { Character, type CharacterProps } from "./Character";
export {
  ATTENTION_AFTER_MS,
  type CharacterDirector,
  createDirectorState,
  type DirectorEvent,
  type DirectorState,
  directorReducer,
  useCharacterDirector,
} from "./director";
export { ANIMALS, type AnimalInfo } from "./roster";
export { type AnimalId, type CharacterState, type JungleId, STATE_DURATION_MS } from "./types";
