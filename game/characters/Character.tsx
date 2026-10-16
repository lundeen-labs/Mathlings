/**
 * `<Character>`: one jungle companion, drawn as a layered vector rig and animated by its clip
 * player. React renders the art once (and again only when the expression changes); every animation
 * step writes part transforms straight onto the SVG, driven by the shared clock.
 *
 * Decorative by default (`aria-hidden`), because the words on screen carry every instruction.
 * Give it a `label` and it becomes one `role="img"` with that name.
 */

import { type ReactNode, useCallback, useContext, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { PALETTE } from "../palette";
import { type Face, type Pose, toTransform } from "./clip";
import { ClockContext } from "./clock";
import { Part, PartContext, type PartRegistrar, starPath } from "./kit";
import { usePoseOnly } from "./motionGate";
import { CharacterPlayer, CONFETTI_COUNT, type Frame } from "./player";
import { useRig } from "./registry";
import type { AnimalId, CharacterState, Rig } from "./types";

export interface CharacterProps {
  animal: AnimalId;
  state: CharacterState;
  /** Width and height in CSS pixels. */
  size: number;
  /** Change it to replay the current state (two first-try answers in a row both celebrate). */
  pulse?: number;
  reducedMotion?: boolean;
  calm?: boolean;
  /** Body colour override; Pixel the Chameleon uses it to change colour. */
  tint?: string;
  /** Called once when a state's time is up and the character has returned to idle. */
  onStateEnd?: (state: CharacterState) => void;
  /** An accessible name. Without it the character is decorative. */
  label?: string;
}

interface Joint {
  el: SVGGElement;
  px: number;
  py: number;
  /** What was last written, so an unchanged part is not touched (no style or paint work for it). */
  transform?: string;
  opacity?: string;
}

function setTransform(joint: Joint, value: string) {
  if (joint.transform === value) return;
  joint.transform = value;
  joint.el.setAttribute("transform", value);
}

const REST = { x: 0, y: 0, r: 0, sx: 1, sy: 1, o: 1 };

const CONFETTI_COLOURS = [
  PALETTE.orange,
  PALETTE.sky,
  PALETTE.lemon,
  PALETTE.purple,
  PALETTE.coral,
  PALETTE.aqua,
  PALETTE.golden,
  PALETTE.mint,
];

function writeJoint(id: string, joint: Joint, pose: Pose, blink: number) {
  if (id === "lid") {
    const b = Math.round(blink * 1000) / 1000;
    setTransform(joint, `translate(${joint.px} ${joint.py}) scale(1 ${b}) translate(${-joint.px} ${-joint.py})`);
    return;
  }
  const p = pose[id] ?? REST;
  setTransform(joint, toTransform(p, joint.px, joint.py));
  if (p.o !== 1 || joint.opacity !== undefined || joint.el.hasAttribute("opacity")) {
    const o = String(Math.round(p.o * 1000) / 1000);
    if (joint.opacity !== o) {
      joint.opacity = o;
      joint.el.setAttribute("opacity", o);
    }
  }
}

function Confetti() {
  const pieces: ReactNode[] = [];
  for (let i = 0; i < CONFETTI_COUNT; i++) {
    const colour = CONFETTI_COLOURS[i % CONFETTI_COLOURS.length];
    const kind = i % 3;
    pieces.push(
      <Part key={i} id={`cf${i}`} at={[0, 0]}>
        {kind === 0 ? (
          <rect x={-4} y={-2.5} width={8} height={5} rx={1.5} fill={colour} />
        ) : kind === 1 ? (
          <path d={starPath(0, 0, 5.5)} fill={colour} />
        ) : (
          <circle r={3.2} fill={colour} />
        )}
      </Part>,
    );
  }
  return <g data-confetti="">{pieces}</g>;
}

function RigView({ rig, state, size, pulse = 0, reducedMotion, calm, tint, onStateEnd, label }: CharacterProps & { rig: Rig }) {
  const clock = useContext(ClockContext);
  const poseOnly = usePoseOnly(reducedMotion, calm);
  const uid = `ch${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const svgRef = useRef<SVGSVGElement | null>(null);
  const joints = useRef(new Map<string, Set<Joint>>());
  const player = useRef<CharacterPlayer | null>(null);
  if (player.current === null) player.current = new CharacterPlayer(rig, clock.now());
  const lastFrame = useRef<Frame | null>(null);
  const lastKey = useRef("");
  const poseOnlyRef = useRef(poseOnly);
  poseOnlyRef.current = poseOnly;
  const onEnd = useRef(onStateEnd);
  onEnd.current = onStateEnd;

  const [face, setFace] = useState<Face>(rig.face);
  const [confetti, setConfetti] = useState(false);

  const register: PartRegistrar = useCallback((id, el, px, py) => {
    const joint = { el, px, py };
    let set = joints.current.get(id);
    if (!set) {
      set = new Set();
      joints.current.set(id, set);
    }
    set.add(joint);
    const frame = lastFrame.current;
    if (frame) writeJoint(id, joint, frame.pose, frame.blink);
    return () => {
      set.delete(joint);
    };
  }, []);

  const apply = useCallback((now: number, force = false) => {
    const p = player.current;
    if (!p) return;
    const { frame, ended } = p.tick(now, poseOnlyRef.current);
    const key = `${p.current}|${frame.t}|${frame.blink}|${poseOnlyRef.current}`;
    if (!force && !ended && key === lastKey.current) return;
    lastKey.current = key;
    lastFrame.current = frame;
    for (const [id, set] of joints.current) {
      for (const joint of set) writeJoint(id, joint, frame.pose, frame.blink);
    }
    svgRef.current?.setAttribute("data-state", p.current);
    setFace((prev) => (prev.eyes === frame.face.eyes && prev.mouth === frame.face.mouth ? prev : frame.face));
    setConfetti(frame.confetti);
    if (ended) onEnd.current?.(ended);
  }, []);

  // Start the state (again, when `pulse` changes) before the browser paints.
  useLayoutEffect(() => {
    player.current?.play(state, clock.now());
    apply(clock.now(), true);
  }, [state, pulse, clock, apply]);

  // A switch of reduced motion or calm mode re-poses at once.
  useLayoutEffect(() => {
    apply(clock.now(), true);
  }, [poseOnly, clock, apply]);

  useEffect(() => clock.subscribe((now) => apply(now)), [clock, apply]);

  const Art = rig.Art;
  return (
    <svg
      ref={svgRef}
      width={size}
      height={size}
      viewBox={rig.viewBox}
      overflow="visible"
      style={{ overflow: "visible", display: "block" }}
      focusable="false"
      data-testid="character"
      data-animal={rig.id}
      data-state={state}
      data-still={poseOnly ? "true" : "false"}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <PartContext.Provider value={register}>
        <Art face={face} uid={uid} {...(tint ? { tint } : {})} />
        {confetti && <Confetti />}
      </PartContext.Provider>
    </svg>
  );
}

/**
 * A jungle companion in a given state. The art for each animal loads on first use; until it has
 * arrived the character's square is held empty so the layout never jumps.
 */
export function Character(props: CharacterProps) {
  const rig = useRig(props.animal);
  if (!rig) {
    return (
      <svg
        width={props.size}
        height={props.size}
        viewBox="0 0 200 200"
        style={{ display: "block" }}
        focusable="false"
        data-testid="character"
        data-animal={props.animal}
        data-state={props.state}
        data-loading="true"
        role={props.label ? "img" : undefined}
        aria-label={props.label}
        aria-hidden={props.label ? undefined : true}
      />
    );
  }
  return <RigView key={rig.id} rig={rig} {...props} />;
}
