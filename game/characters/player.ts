/**
 * The clip player: one state machine per character on screen.
 *
 * Each frame it composes, in order:
 *   1. the state's clip (or the endless 2 s idle breath),
 *   2. while idle, the animal's occasional personality gesture, layered on the breath,
 *   3. confetti piece positions during the level 3 celebration,
 *   4. the blink (a separate 0-to-1 lid closure), every 3.2 to 3.9 s.
 *
 * Time is quantised to fixed 1/60 s steps, and every schedule (gesture, blink, confetti) is a fixed
 * table rather than a random draw, so a given clock reading always gives the same frame.
 *
 * Under reduced motion or calm mode (`poseOnly`) a state shows one still pose for its whole
 * length, the idle breath stands still, gestures and confetti flight stop, and only the blink
 * continues, as the plan allows.
 */

import { type Clip, type Face, faceAt, layer, type Pose, quantise, restPose, sampleClip } from "./clip";
import { type CharacterState, type Rig, STATE_DURATION_MS } from "./types";

/** First personality gesture this long into an idle stretch, then one every GESTURE_EVERY_MS. */
export const GESTURE_FIRST_MS = 4000;
export const GESTURE_EVERY_MS = 9000;

/** Gaps between blinks: a fixed cycle inside the spec's "every 3-4 seconds". */
export const BLINK_GAPS_MS = [3200, 3700, 3400, 3900] as const;
export const BLINK_MS = 180;

export const CONFETTI_COUNT = 26;
/** Where confetti leaves from, in the 200 by 200 rig board. */
const CONFETTI_ORIGIN = { x: 100, y: 70 };
/** Air drag on confetti (per ms) and the flutter-down speed it settles to (rig units per ms). */
const CONFETTI_DRAG = 0.003;
const CONFETTI_FALL = 0.045;
/** The still confetti picture shown under reduced motion: the burst as it looks this far in. */
const CONFETTI_POSE_MS = 760;

export interface Frame {
  /** The quantised time into the current state (ms). */
  t: number;
  pose: Pose;
  face: Face;
  /** Eyelid closure from 0 (open) to 1 (shut). */
  blink: number;
  /** Whether the confetti pieces are on screen. */
  confetti: boolean;
}

export interface Tick {
  frame: Frame;
  /** Set on the one tick where a state's time ran out (the player is now idle). */
  ended: CharacterState | null;
}

/** Lid closure at absolute time `ms` since the character appeared. */
export function blinkAt(ms: number): number {
  const cycle = BLINK_GAPS_MS.reduce((a, b) => a + b, 0);
  let local = ms % cycle;
  for (const gap of BLINK_GAPS_MS) {
    if (local < gap) {
      const into = local - (gap - BLINK_MS);
      if (into < 0) return 0;
      const half = BLINK_MS / 2;
      return into < half ? into / half : Math.max(0, 1 - (into - half) / half);
    }
    local -= gap;
  }
  return 0;
}

/** Fixed launch table for confetti: angle spread across the upper half, varied speed and spin. */
function confettiLaunch(i: number) {
  const golden = 2.399963229728653; // the golden angle, so pieces never bunch up
  const spread = (((i * golden) % (2 * Math.PI)) / (2 * Math.PI) - 0.5) * 2.6; // radians either side of up
  const angle = -Math.PI / 2 + spread;
  const speed = 0.16 + ((i * 7) % 11) * 0.018; // rig units per ms
  return { vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, spin: ((i % 5) - 2) * 0.5 };
}

export function confettiPose(t: number, duration: number): Pose {
  const pose: Pose = {};
  for (let i = 0; i < CONFETTI_COUNT; i++) {
    const { vx, vy, spin } = confettiLaunch(i);
    const fadeFrom = duration * 0.7;
    const p = restPose();
    // Thrown out against air drag, then fluttering down at a steady speed with a little sway.
    const thrown = (1 - Math.exp(-CONFETTI_DRAG * t)) / CONFETTI_DRAG;
    p.x = CONFETTI_ORIGIN.x + vx * thrown + 4 * Math.sin(t * 0.006 + i);
    p.y = CONFETTI_ORIGIN.y + (vy - CONFETTI_FALL) * thrown + CONFETTI_FALL * t;
    p.r = spin * t;
    p.o = t < 60 ? t / 60 : t > fadeFrom ? Math.max(0, 1 - (t - fadeFrom) / (duration - fadeFrom)) : 1;
    pose[`cf${i}`] = p;
  }
  return pose;
}

export class CharacterPlayer {
  private state: CharacterState = "idle";
  private since: number;
  private readonly born: number;

  constructor(
    private readonly rig: Rig,
    now: number,
  ) {
    this.since = now;
    this.born = now;
  }

  get current(): CharacterState {
    return this.state;
  }

  /** Start (or restart) a state at `now`. */
  play(state: CharacterState, now: number): void {
    this.state = state;
    this.since = now;
  }

  tick(now: number, poseOnly: boolean): Tick {
    let ended: CharacterState | null = null;
    if (this.state !== "idle") {
      const end = this.since + STATE_DURATION_MS[this.state];
      if (now >= end) {
        ended = this.state;
        this.state = "idle";
        this.since = end;
      }
    }
    return { frame: this.frameAt(now, poseOnly), ended };
  }

  private frameAt(now: number, poseOnly: boolean): Frame {
    const rig = this.rig;
    const clip: Clip = rig.clips[this.state];
    const t = quantise(now - this.since);
    const blink = blinkAt(quantise(now - this.born));

    if (poseOnly) {
      const at = this.state === "idle" ? 0 : (clip.pose ?? clip.duration * 0.4);
      const pose = sampleClip(this.state === "idle" ? rig.clips.idle : clip, at, rig.base);
      const confetti = clip.confetti === true;
      return {
        t,
        pose: confetti ? { ...pose, ...confettiPose(CONFETTI_POSE_MS, clip.duration) } : pose,
        face: faceAt(clip, at, rig.face),
        blink,
        confetti,
      };
    }

    let pose = sampleClip(clip, t, rig.base);
    let face = faceAt(clip, t, rig.face);
    if (this.state === "idle") {
      const phase = t - GESTURE_FIRST_MS;
      if (phase >= 0) {
        const within = phase % GESTURE_EVERY_MS;
        if (within < rig.gesture.duration) {
          pose = layer(pose, rig.gesture, within);
          face = faceAt(rig.gesture, within, face);
        }
      }
    }
    const confetti = clip.confetti === true;
    if (confetti) pose = { ...pose, ...confettiPose(t, clip.duration) };
    return { t, pose, face, blink, confetti };
  }
}
