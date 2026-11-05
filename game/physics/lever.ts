/**
 * The seesaw: a damped lever. The beam turns about its pivot from the torque of the
 * weights on each pan, a restoring torque (its centre of mass hangs below the pivot, as
 * on a real balance) pulls it back toward level, and friction at the pivot damps the
 * swing:
 *
 *   I·θ'' = W·(right − left)·cos θ − K·sin θ − C·θ'
 *
 * θ is the beam angle in radians, positive clockwise on screen (the right end goes down).
 * `right` and `left` are the stones resting on each pan, `W` the torque of one stone at
 * the pan's arm, `K` the restoring stiffness, `C` the pivot damping, `I` the beam's moment
 * of inertia. End stops at ±{@link MAX_TILT} bounce the beam back softly.
 *
 * Equal loads have zero weight torque, so the restoring torque settles the beam level;
 * unequal loads settle where the two torques cancel, tan θ = W·Δ/K, toward the heavier
 * side. One stone of difference settles at 5 degrees, two at 10, three at 15 (just short
 * of the stop), four or more rest on the stop. The beam is under-damped (damping ratio 0.18) so a change wobbles two or three
 * times before it settles; it then snaps to its exact rest angle and sleeps.
 */

import { DT } from "./ballistic";

/** The end stops, radians (15 degrees). */
export const MAX_TILT = (15 * Math.PI) / 180;
/** Torque of one stone relative to the restoring stiffness: one stone tilts 5 degrees. */
const WEIGHT_TORQUE = Math.tan((5 * Math.PI) / 180);
const RESTORE = 1;
/** Moment of inertia: natural frequency sqrt(K/I) = 8.2 rad/s (a 1.3 Hz wobble). */
const INERTIA = RESTORE / 67;
/** Pivot damping for a damping ratio of 0.18. */
const DAMPING = 2 * 0.18 * Math.sqrt(RESTORE * INERTIA);
/** Fraction of the angular speed kept (reversed) when the beam hits an end stop. */
const STOP_RESTITUTION = 0.3;
const SETTLE_ANGLE = 0.0015;
const SETTLE_SPEED = 0.01;

export interface LeverSide {
  /** The pan's snap id; bodies landed in it add to this side's load. `null` = no pan snap. */
  snapId: string | null;
  /** Weights drawn on this side that are not bodies (a lesson's known side). */
  fixed: number;
}

export interface Lever {
  id: string;
  /** Pivot, scene px. */
  pivot: { x: number; y: number };
  /** Pivot-to-pan distance along the beam, scene px. */
  arm: number;
  left: LeverSide;
  right: LeverSide;
  /** Beam angle (radians, clockwise positive) and angular speed (radians / s). */
  angle: number;
  speed: number;
  asleep: boolean;
  /**
   * The beam is propped where it is: it stays at its angle and the stones on its pans are not weighed
   * until it is let go (a board that asks the child to decide before the seesaw shows the answer). A
   * beam held from the start rests at the tilt of its starting loads, never level unless they are equal
   * (fix-verify, 2026-11-05: a held beam drawn level read as "balanced" with 4 stones against 7).
   * Absent or false: it weighs as usual.
   */
  held?: boolean;
}

export function createLever(init: Omit<Lever, "angle" | "speed" | "asleep">, left = 0, right = 0): Lever {
  const lever: Lever = { ...init, angle: 0, speed: 0, asleep: true };
  lever.angle = leverEquilibrium(left + init.left.fixed, right + init.right.fixed);
  return lever;
}

/** The angle the beam settles at for these loads (radians, clockwise positive). */
export function leverEquilibrium(left: number, right: number): number {
  const a = Math.atan((WEIGHT_TORQUE * (right - left)) / RESTORE);
  return Math.max(-MAX_TILT, Math.min(MAX_TILT, a));
}

/** Advance the lever one fixed step under these loads. Returns true while it is moving. */
export function stepLever(lever: Lever, left: number, right: number): boolean {
  const rest = leverEquilibrium(left, right);
  if (lever.asleep) {
    if (lever.angle === rest) return false;
    lever.asleep = false;
  }
  const torque =
    WEIGHT_TORQUE * (right - left) * Math.cos(lever.angle) - RESTORE * Math.sin(lever.angle) - DAMPING * lever.speed;
  lever.speed += (torque / INERTIA) * DT;
  lever.angle += lever.speed * DT;
  if (lever.angle > MAX_TILT || lever.angle < -MAX_TILT) {
    const stop = Math.sign(lever.angle) * MAX_TILT;
    lever.angle = stop;
    // Resting contact: the load pushes the beam into the stop and it arrives no faster than
    // two steps of that push (plus the settle speed) would make it. Without this the
    // reflected speed converges to a small non-zero value and the beam never sleeps.
    const push = WEIGHT_TORQUE * (right - left) * Math.cos(stop) - RESTORE * Math.sin(stop);
    if (rest === stop && Math.abs(lever.speed) <= (2 * Math.abs(push) * DT) / INERTIA + SETTLE_SPEED) {
      lever.speed = 0;
      lever.asleep = true;
      return false;
    }
    lever.speed = -lever.speed * STOP_RESTITUTION;
  }
  if (Math.abs(lever.angle - rest) < SETTLE_ANGLE && Math.abs(lever.speed) < SETTLE_SPEED) {
    lever.angle = rest;
    lever.speed = 0;
    lever.asleep = true;
    return false;
  }
  return true;
}

/** Jump straight to the rest angle (reduced motion and calm mode). */
export function settleLever(lever: Lever, left: number, right: number): void {
  lever.angle = leverEquilibrium(left, right);
  lever.speed = 0;
  lever.asleep = true;
}

/**
 * How far a pan has moved from where it hangs when the beam is level (scene px). The pans
 * hang from the beam ends and stay upright, so they translate and never rotate.
 */
export function panOffset(lever: Lever, side: "left" | "right"): { x: number; y: number } {
  const c = Math.cos(lever.angle);
  const s = Math.sin(lever.angle);
  return side === "right"
    ? { x: lever.arm * c - lever.arm, y: lever.arm * s }
    : { x: lever.arm - lever.arm * c, y: -lever.arm * s };
}
