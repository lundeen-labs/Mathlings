/**
 * Binds a {@link Scene} to the board's physics world ({@link import("./physics/world")}).
 *
 * The scene stays the single source of truth for WHERE a piece is: grading, the live
 * captions and every button's label read the scene, and the scene changes in one step
 * (a drop puts the piece in its slot at once). The physics world only decides how the
 * piece is DRAWN getting there: it follows the hand through a spring, falls into the slot
 * with one bounce, flies home on an arc, hops tick by tick, rides the seesaw pan. Every
 * motion ends exactly on the scene position, so what is drawn at rest is what is counted.
 *
 * Scene → world:
 *  - scene events: a pick-up starts the drag spring; a drop into a slot starts a drop
 *    flight (a frog on its track hops lily pad by lily pad instead); a drop with no slot
 *    flies the piece home;
 *  - {@link PhysicsBinding.sync} on every render: moves the drag anchor, adds bodies for
 *    new pieces, removes bodies for gone ones, glides a piece the scene moved without an
 *    event (a neighbour left its zone), and turns "ten ones vanished and a ten appeared"
 *    into the ones gathering into the ten (and a ten broken into ones into the ones
 *    springing out of it).
 *
 * The frame loop runs only while something moves: it advances the fixed-step clock to the
 * frame time, writes each moving piece's transform straight onto its element (no React
 * render per frame), and stops as soon as the world is asleep. Under reduced motion or
 * calm mode the world is `instant`: no loop runs, every motion is already at its end.
 */

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Entity, Scene, SceneEvent } from "../interaction/scene";
import { onSceneEvent } from "../interaction/scene";
import { advanceTo, createClock, type Clock } from "./physics/clock";
import { createLever, leverEquilibrium, panOffset, type Lever, type LeverSide } from "./physics/lever";

import {
  addBody,
  addLever,
  carrierOffset,
  createWorld,
  drop,
  finishAll,
  flyHome,
  follow,
  ghost,
  ghostTo,
  glide,
  hopAlong,
  jump,
  leverLoads,
  poseOf,
  pop,
  removeBody,
  restTarget,
  setAnchor,
  setHeld,
  wiggle,
  worldAsleep,
  type Bounds,
  type Pose,
  type World,
} from "./physics/world";

/** How far a dragged piece is drawn toward the open slot it is over (0 = none, 1 = onto it). */
const MAGNET_PULL = 0.35;

/**
 * Where a dragged piece is drawn: under the finger, leaning a third of the way into the open slot
 * it is inside the capture radius of, so the child feels "it will go there" before letting go. A slot
 * is where it is drawn (a pan on a tilted seesaw, `Scene.snapOffset`), the same place the drop is
 * caught (`interaction/snap.ts` `resolveSnap`).
 */
function magnetised(scene: Scene, e: Entity): { x: number; y: number } {
  let best: { x: number; y: number } | null = null;
  let bestD = Infinity;
  for (const s of scene.snaps) {
    if (!s.accepts.includes(e.kind) || s.occupants.length >= s.capacity) continue;
    const off = scene.snapOffset?.(s);
    const at = off === undefined ? s.pos : { x: s.pos.x + off.x, y: s.pos.y + off.y };
    const d = Math.hypot(at.x - e.pos.x, at.y - e.pos.y);
    if (d <= s.radius && d < bestD) {
      best = at;
      bestD = d;
    }
  }
  if (best === null) return e.pos;
  return { x: e.pos.x + (best.x - e.pos.x) * MAGNET_PULL, y: e.pos.y + (best.y - e.pos.y) * MAGNET_PULL };
}

/** A seesaw on the board: where it pivots, how long its arms are, and which pan snap is which side. */
export interface StageLever {
  pivot: { x: number; y: number };
  arm: number;
  left: LeverSide;
  right: LeverSide;
  /** Prop the beam where it is and weigh nothing until this turns false (see `Lever.held`). */
  held?: boolean;
  /**
   * Prop the beam the moment any piece moves, before the board's next render turns `held` on: a board
   * that weighs only on Done (BalanceScale's Swap Sides and Mystery Stone). Without it a stone moved after
   * a Done would land, and with motion off the beam would settle at the new verdict, before the hold
   * arrived (fix-verify, 2026-11-05).
   */
  holdOnMove?: boolean;
}

/** What the decor needs to draw the seesaw where the physics has it. */
export interface LeverView {
  /** Beam angle now, degrees clockwise. */
  angle: number;
  /** The angle the beam settles at for the stones on it now, whole degrees. */
  restAngle: number;
  left: { x: number; y: number };
  right: { x: number; y: number };
}

/** A piece removed from the scene that is still being drawn (gathering into a ten). */
export interface GhostPiece {
  id: string;
  kind: Entity["kind"];
  shape: Entity["shape"];
  locked: boolean;
  /** The piece's own data as it left (its skin and look, `game/story.ts` `skinOf`). */
  data?: Entity["data"];
}

/** Extra lift scale and shadow at full lift. */
const LIFT_SCALE = 0.14;

const now = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

function half(e: Entity): { w: number; h: number } {
  return e.shape.type === "circle" ? { w: e.shape.r, h: e.shape.r } : { w: e.shape.w / 2, h: e.shape.h / 2 };
}

/** What a piece weighs on a seesaw pan, in stones: its scene's `data.mass`, else one stone. */
function massOf(e: Entity | undefined): number {
  const m = e?.data?.mass;
  return typeof m === "number" ? m : 1;
}

/** The outer (button) transform and shadow for a pose. At rest it is exactly the static layout's. */
export function pieceTransform(pose: Pose, box: { w: number; h: number }, origin: { x: number; y: number }): string {
  const left = pose.x - origin.x - box.w / 2;
  const top = pose.y - origin.y - box.h / 2;
  return `translate(${left}px, ${top}px) scale(${1 + LIFT_SCALE * pose.lift})`;
}

export function pieceShadow(pose: Pose): string {
  const l = pose.lift;
  if (l === 0) return "drop-shadow(0 2px 2px rgba(0,0,0,.18))";
  return `drop-shadow(0 ${(2 + 8 * l).toFixed(2)}px ${(2 + 6 * l).toFixed(2)}px rgba(0,0,0,${(0.18 + 0.1 * l).toFixed(3)}))`;
}

/** The art's own transform: wiggle angle, landing squash, drag stretch. `none` at rest. */
export function artTransform(pose: Pose): string {
  const still = pose.angle === 0 && pose.scaleX === 1 && pose.scaleY === 1 && pose.stretch === 0;
  if (still) return "none";
  const s = 1 + pose.stretch;
  return (
    `rotate(${pose.angle.toFixed(3)}deg) scale(${pose.scaleX.toFixed(4)}, ${pose.scaleY.toFixed(4)}) ` +
    `rotate(${pose.stretchDir.toFixed(2)}deg) scale(${s.toFixed(4)}, ${(1 / s).toFixed(4)}) rotate(${(-pose.stretchDir).toFixed(2)}deg)`
  );
}

export interface PhysicsBinding {
  world: World;
  /** Reconcile the world with the scene (call during render; idempotent). */
  sync: () => void;
  pose: (id: string) => Pose | null;
  /**
   * Register a piece's element (`art` is the inner element that squashes and wiggles;
   * `z` its stacking order at rest — a moving piece is drawn above everything).
   */
  register: (
    id: string,
    el: HTMLElement | null,
    art: HTMLElement | null,
    box: { w: number; h: number },
    z: number,
  ) => void;
  /** Pieces gone from the scene that are still drawn on their way out (read after {@link sync}). */
  ghosts: () => GhostPiece[];
  /** The seesaw's pose now (read after {@link sync}), or null when the board has none. */
  readonly lever: LeverView | null;
  /**
   * How far a piece is drawn from its scene position by the pan it rides (scene px; zero for a piece
   * on no pan). The stage hit-tests a press against it (`Scene.hitOffset`), so a stone on a tilted pan
   * is picked where it is seen.
   */
  offsetOf: (id: string) => { x: number; y: number };
  /**
   * How far a slot is drawn from its scene position by the beam it hangs from: a lever pan's offset at
   * the beam's angle now, zero for any other slot. The stage catches a drop against it (`Scene.snapOffset`).
   */
  snapOffsetOf: (snapId: string) => { x: number; y: number };
  wiggle: (id: string, strength?: number) => void;
  setHeld: (id: string, held: boolean) => void;
  /** Placed pieces jump in turn (the celebration). */
  celebrate: (ids: string[]) => void;
  /** True while a pick-up event has fired since `markPress` (so a release was a drag, not a tap). */
  pickedSincePress: () => boolean;
  markPress: () => void;
}

export interface UsePhysicsOpts {
  scene: Scene;
  bounds: Bounds;
  motion: boolean;
  lever?: StageLever;
  /** Scene origin of the stage's drawing (scene px at the stage's top-left). */
  origin: { x: number; y: number };
  /** Root element: lever parts (`[data-lever-part]`) inside it are moved every frame. */
  root: React.RefObject<HTMLElement | null>;
  /** A drop just landed (for the landing puff). Scene px. */
  onLand?: (x: number, y: number) => void;
}

export function usePhysics(opts: UsePhysicsOpts): PhysicsBinding {
  const { scene, bounds, motion } = opts;
  const state = useRef<{
    world: World;
    clock: Clock;
    lever: Lever | null;
    known: Map<string, GhostPiece>;
  } | null>(null);
  if (state.current === null) {
    const world = createWorld({ bounds, instant: !motion });
    let lever: Lever | null = null;
    if (opts.lever !== undefined) {
      // The weight on a pan at the start: each piece on it weighs its own mass (one stone each by default).
      const occ = (side: LeverSide) =>
        side.snapId === null
          ? 0
          : (scene.snaps.find((s) => s.id === side.snapId)?.occupants ?? []).reduce((sum, id) => sum + massOf(scene.entities.get(id)), 0);
      lever = createLever({ id: "seesaw", ...opts.lever }, occ(opts.lever.left), occ(opts.lever.right));
      addLever(world, lever);
    }
    for (const e of scene.entities.values()) {
      const b = addBody(world, e.id, e.pos, half(e), [], massOf(e));
      if (lever !== null && e.occupies !== null && (e.occupies === lever.left.snapId || e.occupies === lever.right.snapId)) {
        b.carrier = e.occupies;
        b.carrierWeight = 1;
        b.landed = true;
      }
    }
    state.current = { world, clock: createClock(world, now()), lever, known: new Map() };
  }
  const st = state.current;
  const { world, clock } = st;
  world.bounds = bounds;

  const els = useRef(
    new Map<string, { el: HTMLElement; art: HTMLElement | null; box: { w: number; h: number }; z: number; still: boolean }>(),
  );
  const raf = useRef<number | null>(null);
  const picked = useRef(false);
  const [, setFrame] = useState(0);
  const optsRef = useRef(opts);
  optsRef.current = opts;

  const leverPans = useCallback(
    (snapId: string | null) => st.lever !== null && snapId !== null && (snapId === st.lever.left.snapId || snapId === st.lever.right.snapId),
    [st],
  );

  // ---- the frame loop ------------------------------------------------------
  const write = useCallback(() => {
    const { origin, root } = optsRef.current;
    for (const [id, rec] of els.current) {
      const b = world.bodies.get(id);
      if (b === undefined) continue;
      // A sleeping piece on a still pan is written once, then left alone.
      const riding = b.carrier !== null && st.lever !== null && !st.lever.asleep;
      if (b.asleep && !riding && rec.still) continue;
      const pose = poseOf(world, b);
      rec.el.style.transform = pieceTransform(pose, rec.box, origin);
      rec.el.style.filter = pieceShadow(pose);
      rec.el.style.opacity = pose.hidden ? "0" : "";
      rec.el.style.zIndex = String(b.asleep ? rec.z : Math.max(rec.z, 30));
      if (rec.art !== null) rec.art.style.transform = artTransform(pose);
      rec.still = b.asleep && !riding;
    }
    const l = st.lever;
    const r = root.current;
    if (l !== null && r !== null) {
      const view = leverView(world, l);
      for (const part of r.querySelectorAll<SVGElement>("[data-lever-part]")) {
        const which = part.getAttribute("data-lever-part");
        if (which === "beam") {
          part.setAttribute("transform", `rotate(${view.angle.toFixed(3)} ${l.pivot.x} ${l.pivot.y})`);
          part.setAttribute("data-angle", String(view.restAngle));
        } else if (which === "pan-left" || which === "pan-right") {
          const o = which === "pan-left" ? view.left : view.right;
          part.setAttribute("transform", `translate(${o.x.toFixed(3)} ${o.y.toFixed(3)})`);
        }
      }
    }
  }, [world, st]);

  const countGhosts = useCallback(() => {
    let n = 0;
    for (const b of world.bodies.values()) if (b.ghost || b.waitFor.length > 0) n++;
    return n;
  }, [world]);

  const tick = useCallback(
    (t: number) => {
      raf.current = null;
      const before = countGhosts();
      advanceTo(clock, t);
      const onLand = optsRef.current.onLand;
      for (const l of world.landings.splice(0)) {
        const b = world.bodies.get(l.id);
        const p = b === undefined ? l : poseOf(world, b);
        onLand?.(p.x, p.y);
      }
      write();
      if (countGhosts() !== before) setFrame((f) => f + 1);
      if (!worldAsleep(world) && !world.instant) raf.current = requestAnimationFrame(tick);
      // Say on the board whether the physics frame loop is running, so a test (and a curious
      // grown-up in devtools) can see it stop once everything has come to rest.
      optsRef.current.root.current?.setAttribute("data-physics", raf.current === null ? "asleep" : "moving");
    },
    [clock, world, write, countGhosts],
  );

  const kick = useCallback(() => {
    if (world.instant) {
      finishAll(world);
      world.landings.length = 0;
      return;
    }
    if (raf.current !== null || typeof requestAnimationFrame === "undefined") return;
    if (worldAsleep(world)) return;
    raf.current = requestAnimationFrame(tick);
    optsRef.current.root.current?.setAttribute("data-physics", "moving");
  }, [world, tick]);

  useEffect(
    () => () => {
      if (raf.current !== null) cancelAnimationFrame(raf.current);
      raf.current = null;
    },
    [],
  );

  // The beam propped where it is, or let go to weigh what is on its pans (BalanceScale's Done on Swap Sides
  // and Mystery Stone): the beam swings to its new rest, or jumps there without motion.
  // Read on every render (no deps): `holdOnMove` may have propped the beam since the last one.
  const held = opts.lever?.held ?? false;
  useLayoutEffect(() => {
    const l = st.lever;
    if (l === null || (l.held ?? false) === held) return;
    l.held = held;
    l.asleep = false;
    if (world.instant) finishAll(world);
    write();
    kick();
  });

  // Motion switched off mid-flight: everything jumps to its end.
  useLayoutEffect(() => {
    world.instant = !motion;
    if (!motion) {
      finishAll(world);
      world.landings.length = 0;
      write();
    }
  }, [motion, world, write]);

  /** Bring the world up to now, then apply a command there. */
  const command = useCallback(
    (fn: () => void) => {
      if (!world.instant) advanceTo(clock, now());
      fn();
      kick();
    },
    [clock, world, kick],
  );

  // ---- scene events --------------------------------------------------------
  const hopPath = useCallback(
    (e: Entity): Array<{ x: number; y: number }> => {
      const c = e.constraint;
      const b = world.bodies.get(e.id);
      if (c === undefined || c.type !== "axis" || b === undefined) return [e.pos];
      const dx = c.to.x - c.from.x;
      const dy = c.to.y - c.from.y;
      const len = Math.hypot(dx, dy) || 1;
      const proj = (p: { x: number; y: number }) => ((p.x - c.from.x) * dx + (p.y - c.from.y) * dy) / len;
      const start = proj({ x: b.x, y: b.y });
      const end = proj(e.pos);
      const dir = Math.sign(end - start);
      if (dir === 0) return [e.pos];
      const stops = scene.snaps
        .filter((s) => s.accepts.includes(e.kind))
        .map((s) => ({ p: s.pos, d: proj(s.pos) }))
        .filter((s) => (s.d - start) * dir > 1 && (end - s.d) * dir > 1)
        .sort((a, z) => (a.d - z.d) * dir)
        .map((s) => ({ x: s.p.x, y: s.p.y }));
      return [...stops, { x: e.pos.x, y: e.pos.y }];
    },
    [scene, world],
  );

  useEffect(
    () =>
      onSceneEvent(scene, (ev: SceneEvent) => {
        const e = scene.entities.get(ev.entityId);
        if (e === undefined || !world.bodies.has(ev.entityId)) return;
        if (st.lever !== null && optsRef.current.lever?.holdOnMove === true) st.lever.held = true; // propped before it can weigh the move
        if (ev.type === "pickup") {
          picked.current = true;
          command(() => follow(world, e.id, e.pos));
          return;
        }
        if (e.occupies === null) {
          command(() => flyHome(world, e.id, e.pos));
          return;
        }
        // Read where the piece IS, not where the event says: a listener may already have
        // moved it on (free play sends a tapped stone to its own side's pan).
        const carrier = leverPans(e.occupies) ? e.occupies : null;
        if (e.constraint?.type === "axis") command(() => hopAlong(world, e.id, hopPath(e), { carrier }));
        else command(() => drop(world, e.id, e.pos, { carrier }));
      }),
    [scene, world, command, hopPath, leverPans],
  );

  // ---- render-time reconcile ------------------------------------------------
  const sync = useCallback(() => {
    const present = scene.entities;
    for (const e of present.values()) {
      st.known.set(e.id, { id: e.id, kind: e.kind, shape: e.shape, locked: Boolean(e.data?.locked), data: e.data });
    }
    const removed = [...world.bodies.values()].filter((b) => !b.ghost && !present.has(b.id));
    const added = [...present.values()].filter((e) => !world.bodies.has(e.id));
    if (removed.length > 0 || added.length > 0) {
      const rods = added.filter((e) => e.kind === "rod");
      if (removed.length >= 2 && rods.length === 1) {
        // ten ones gathered into a ten: the ones rush together, the ten appears and jumps to its zone
        const ends = removed.map(restTarget);
        const c = { x: ends.reduce((s, p) => s + p.x, 0) / ends.length, y: ends.reduce((s, p) => s + p.y, 0) / ends.length };
        for (const b of removed) ghostTo(world, b.id, c);
        const rod = rods[0];
        addBody(world, rod.id, c, half(rod), removed.map((b) => b.id), massOf(rod));
        drop(world, rod.id, rod.pos);
        for (const e of added) if (e !== rod) addBody(world, e.id, e.pos, half(e), [], massOf(e));
      } else if (removed.length === 1 && st.known.get(removed[0].id)?.kind === "rod" && added.length >= 2) {
        // a ten broken into ones: the ones spring out of where the ten lands
        const from = restTarget(removed[0]);
        ghost(world, removed[0].id);
        const waitFor = world.bodies.has(removed[0].id) ? [removed[0].id] : [];
        added.forEach((e, i) => {
          addBody(world, e.id, from, half(e), waitFor, massOf(e));
          drop(world, e.id, e.pos, { delay: i * 3 });
        });
      } else {
        for (const b of removed) removeBody(world, b.id);
        for (const e of added) {
          addBody(world, e.id, e.pos, half(e), [], massOf(e));
          pop(world, e.id);
        }
      }
    }
    for (const e of present.values()) {
      const b = world.bodies.get(e.id);
      if (b === undefined) continue;
      b.mass = massOf(e); // what it weighs follows its scene (a scene may weigh a piece differently later)
      if (b.motion.kind === "follow") {
        setAnchor(world, e.id, magnetised(scene, e));
        continue;
      }
      const end = restTarget(b);
      const onPan = leverPans(e.occupies) ? e.occupies : null;
      if (Math.abs(end.x - e.pos.x) < 0.5 && Math.abs(end.y - e.pos.y) < 0.5 && b.carrier === onPan) continue;
      // The scene moved it without an event (a zone re-arranged after a neighbour left).
      if (b.carrier !== onPan) drop(world, e.id, e.pos, { carrier: onPan });
      else if (e.constraint?.type === "axis") hopAlong(world, e.id, hopPath(e), { carrier: onPan });
      else glide(world, e.id, e.pos);
    }
    if (world.instant) {
      finishAll(world);
      world.landings.length = 0;
    }
  }, [scene, world, st, hopPath, leverPans]);

  // After each render: write the current poses and run the loop if anything moves.
  useLayoutEffect(() => {
    write();
    kick();
  });

  // One binding object for the life of the board: every method is stable, so effects
  // that call them (the celebration, the keyboard lift) never re-run on a re-render.
  return useMemo<PhysicsBinding>(
    () => ({
      world,
      sync,
      pose: (id) => {
        const b = world.bodies.get(id);
        return b === undefined ? null : poseOf(world, b);
      },
      register: (id, el, art, box, z) => {
        if (el === null) els.current.delete(id);
        else els.current.set(id, { el, art, box, z, still: false });
      },
      ghosts: () => {
        const out: GhostPiece[] = [];
        for (const b of world.bodies.values()) {
          const g = b.ghost ? st.known.get(b.id) : undefined;
          if (g !== undefined) out.push(g);
        }
        return out;
      },
      get lever() {
        return st.lever === null ? null : leverView(world, st.lever);
      },
      offsetOf: (id) => {
        const b = world.bodies.get(id);
        return b === undefined ? { x: 0, y: 0 } : carrierOffset(world, b);
      },
      snapOffsetOf: (snapId) => {
        const l = st.lever;
        if (l === null) return { x: 0, y: 0 };
        if (snapId === l.left.snapId) return panOffset(l, "left");
        if (snapId === l.right.snapId) return panOffset(l, "right");
        return { x: 0, y: 0 };
      },
      wiggle: (id, strength) => command(() => wiggle(world, id, strength)),
      setHeld: (id, held) => command(() => setHeld(world, id, held)),
      celebrate: (ids) =>
        command(() => {
          ids.forEach((id, i) => jump(world, id, 16, 2, i * 6));
        }),
      pickedSincePress: () => picked.current,
      markPress: () => {
        picked.current = false;
      },
    }),
    [world, sync, st, command],
  );
}

function leverView(world: World, l: Lever): LeverView {
  const { left, right } = leverLoads(world, l);
  return {
    angle: (l.angle * 180) / Math.PI,
    // a held beam rests where it is propped
    restAngle: Math.round(((l.held ? l.angle : leverEquilibrium(left, right)) * 180) / Math.PI),
    left: panOffset(l, "left"),
    right: panOffset(l, "right"),
  };
}
