import type { ReactNode } from "react";
import type { BasePose, Clip, Face } from "./clip";

export type AnimalId = "newton" | "beaker" | "rhythm" | "atlas" | "pixel" | "palette" | "zen" | "echo" | "sage" | "journey";

export type CharacterState =
  | "idle"
  | "welcome"
  | "demonstrate"
  | "celebrate1"
  | "celebrate2"
  | "celebrate3"
  | "encourage"
  | "hint"
  | "support"
  | "attention";

/**
 * How long each state plays, exactly as Tyler's BrainBuddies spec sets it ("Animation Trigger
 * System"): welcome 2 s, demonstration 3 s, celebrations 1.5 / 2.5 / 3.5 s, encouragement 2 s,
 * hint gesture 3 s, extended support 4 s, attention-getting 2 s. Idle is the endless 2 s breath.
 */
export const STATE_DURATION_MS: Record<Exclude<CharacterState, "idle">, number> = {
  welcome: 2000,
  demonstrate: 3000,
  celebrate1: 1500,
  celebrate2: 2500,
  celebrate3: 3500,
  encourage: 2000,
  hint: 3000,
  support: 4000,
  attention: 2000,
};

/** The length of one idle breath, from the spec's "continuous breathing animation (2-second loop)". */
export const IDLE_LOOP_MS = 2000;

export const ACTIVE_STATES = Object.keys(STATE_DURATION_MS) as Exclude<CharacterState, "idle">[];

export const ALL_STATES: readonly CharacterState[] = ["idle", ...ACTIVE_STATES];

export interface ArtProps {
  /** The current expression. */
  face: Face;
  /** A unique prefix for clip-path and gradient ids, so many characters can share one page. */
  uid: string;
  /** Body colour override (Pixel the Chameleon changes colour at runtime). */
  tint?: string;
}

/** One animal: its art (layered SVG parts) and the clip it plays in every state. */
export interface Rig {
  id: AnimalId;
  /** Art coordinates. Every animal is drawn on a 200 by 200 board standing on y = 186. */
  viewBox: string;
  Art: (props: ArtProps) => ReactNode;
  clips: Record<CharacterState, Clip>;
  /** The occasional personality gesture played over the idle breath (monkey scratches, elephant sways). */
  gesture: Clip;
  /** The resting expression. */
  face: Face;
  /** Resting values that differ from the defaults, e.g. a prop that is hidden until a state shows it. */
  base?: BasePose;
}
