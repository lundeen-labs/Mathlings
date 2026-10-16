/**
 * Beaker the Monkey: the energetic scientist in goggles and a lab coat (spec: "Swings through
 * jungle discovering mysteries ... Always curious about why and how things work"). Bouncing,
 * swinging and discovery gestures: he scratches his head when idle, claps, jumps, flips for a
 * mastered skill and scratches his chin while thinking about a hint.
 */

import { PALETTE } from "../../palette";
import type { Clip } from "../clip";
import { Cheek, Eye, INK, line, Mouth, Part, Shadow, Shine, thin, WHITE } from "../kit";
import { breath, clip, face, faces, hops, k, merge, nods, swing } from "../moves";
import type { ArtProps, Rig } from "../types";

const FUR = PALETTE.orange;
const SKIN = PALETTE.peach;

function limb(d: string, width: number, fill: string) {
  return (
    <>
      <path d={d} fill="none" stroke={INK} strokeWidth={width + 9} strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={fill} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
    </>
  );
}

function Arm({ side }: { side: -1 | 1 }) {
  const sx = 100 + side * 28;
  const d = `M ${sx},${134} Q ${sx + side * 16},${150} ${sx + side * 12},${166}`;
  return (
    <Part id={side < 0 ? "armL" : "armR"} at={[sx, 134]}>
      {limb(d, 11, WHITE)}
      <circle cx={sx + side * 12} cy={170} r={8.5} fill={SKIN} {...line} />
    </Part>
  );
}

function Ear({ side }: { side: -1 | 1 }) {
  const cx = 100 + side * 44;
  return (
    <Part id={side < 0 ? "earL" : "earR"} at={[100 + side * 34, 84]}>
      <circle cx={cx} cy={84} r={17} fill={FUR} {...line} />
      <circle cx={cx} cy={85} r={10} fill={SKIN} />
    </Part>
  );
}

function Art({ face: f, uid }: ArtProps) {
  return (
    <g>
      <Shadow rx={40} />
      <Part id="root" at={[100, 186]}>
        <Part id="spin" at={[100, 120]}>
        <Part id="tail" at={[124, 166]}>
          {limb("M 124,166 C 160,172 172,142 160,124 C 152,112 136,120 146,132", 7, FUR)}
        </Part>
        {/* legs and feet */}
        {limb("M 88,160 L 86,178", 12, FUR)}
        {limb("M 112,160 L 114,178", 12, FUR)}
        <ellipse cx={82} cy={182} rx={13} ry={6.5} fill={SKIN} {...line} />
        <ellipse cx={118} cy={182} rx={13} ry={6.5} fill={SKIN} {...line} />
        <Part id="body" at={[100, 182]}>
          {/* lab coat over a peach belly */}
          <path d="M 70,140 Q 70,124 100,123 Q 130,124 130,140 L 133,170 Q 100,180 67,170 Z" fill={WHITE} {...line} />
          <path d="M 91,126 Q 100,129 109,126 L 105,166 Q 100,169 95,166 Z" fill={SKIN} />
          <path d="M 91,126 L 98,146 M 109,126 L 102,146" fill="none" {...thin} />
          <rect x={110} y={146} width={13} height={11} rx={2} fill={WHITE} {...thin} />
          <path d="M 114,148 L 114,141" stroke={PALETTE.coral} strokeWidth={3} strokeLinecap="round" />
          <path d="M 119,148 L 119,143" stroke={PALETTE.sky} strokeWidth={3} strokeLinecap="round" />
        </Part>
        <Arm side={-1} />
        <Arm side={1} />
        <Part id="head" at={[100, 124]}>
          <Ear side={-1} />
          <Ear side={1} />
          <circle cx={100} cy={82} r={42} fill={FUR} {...line} />
          <path d="M 91,44 Q 94,32 100,41 Q 105,30 110,44" fill={FUR} {...line} />
          <Shine cx={80} cy={58} rx={12} ry={7} />
          {/* the face mask */}
          <g fill={SKIN}>
            <circle cx={87} cy={82} r={17} />
            <circle cx={113} cy={82} r={17} />
            <ellipse cx={100} cy={104} rx={27} ry={18} />
          </g>
          <Cheek cx={76} cy={102} r={7} />
          <Cheek cx={124} cy={102} r={7} />
          <circle cx={96} cy={97} r={2} fill={INK} />
          <circle cx={104} cy={97} r={2} fill={INK} />
          <Mouth cx={100} cy={106} w={28} face={f} />
          <Eye cx={87} cy={81} r={11.5} face={f} uid={uid} name="l" lid={SKIN} />
          <Eye cx={113} cy={81} r={11.5} face={f} uid={uid} name="r" lid={SKIN} />
          {/* science goggles pushed up on the forehead */}
          <Part id="goggles" at={[100, 56]}>
            <path d="M 60,60 Q 100,44 140,60" fill="none" stroke={PALETTE.teal} strokeWidth={6} strokeLinecap="round" />
            {[86, 114].map((cx) => (
              <g key={cx}>
                <circle cx={cx} cy={55} r={11} fill={PALETTE.aqua} stroke={INK} strokeWidth={4} />
                <circle cx={cx} cy={55} r={11} fill="none" stroke={PALETTE.teal} strokeWidth={2} />
                <path d={`M ${cx - 5},${51} Q ${cx - 2},${47} ${cx + 3},${48}`} fill="none" stroke={WHITE} strokeWidth={2.5} strokeLinecap="round" />
              </g>
            ))}
          </Part>
        </Part>
        </Part>
      </Part>
    </g>
  );
}

const rest = face("open", "smile");
const happy = face("happy", "grin");

const idle: Clip = clip(
  2000,
  merge(breath(0.04, 2.5), {
    tail: { r: [k(0, 0), k(1000, 6, "inOut"), k(2000, 0, "inOut")] },
    armL: { r: [k(0, 0), k(1000, 3, "inOut"), k(2000, 0, "inOut")] },
    armR: { r: [k(0, 0), k(1000, -3, "inOut"), k(2000, 0, "inOut")] },
  }),
  { loop: true },
);

/** Idle gesture: the head scratch from the spec. */
const gesture: Clip = clip(
  2000,
  {
    armR: { r: [k(0, 0), k(350, -168, "back"), ...swing(350, 1500, 4, 8, -168).slice(1), k(2000, 0, "inOut")] },
    head: { r: [k(0, 0), k(350, 7, "inOut"), k(1500, 7), k(2000, 0, "inOut")] },
    pupils: { x: [k(0, 0), k(300, 3), k(1600, 3), k(2000, 0)], y: [k(0, 0), k(300, -3), k(1600, -3), k(2000, 0)] },
  },
  { faces: faces([0, face("open", "flat")], [1600, rest]) },
);

const armsUp = (t0: number, t1: number, t2: number) => ({
  armL: { r: [k(0, 0), k(t0, 150, "back"), ...swing(t0, t1, 3, 12, 150).slice(1), k(t2, 0, "inOut")] },
  armR: { r: [k(0, 0), k(t0, -150, "back"), ...swing(t0, t1, 3, 12, -150).slice(1), k(t2, 0, "inOut")] },
});

const clips: Rig["clips"] = {
  idle,
  // Spots the child, eyes widen, one arm up, then both arms up in an excited wave.
  welcome: clip(
    2000,
    merge(hops([[600, 300, 10], [1100, 300, 10]]), {
      head: { r: [k(0, 0), k(250, -8, "out"), k(500, 0, "inOut")] },
      armR: { r: [k(0, 0), k(400, -150, "back"), ...swing(400, 1600, 3, 14, -150).slice(1), k(2000, 0, "inOut")] },
      armL: { r: [k(0, 0), k(650, 0), k(850, 150, "back"), k(1600, 150), k(2000, 0, "inOut")] },
    }),
    { faces: faces([0, face("wide", "o")], [350, happy], [1800, rest]), pose: 1000 },
  ),
  // Leans in and points at the activity, tapping it twice, eyes on it.
  demonstrate: clip(
    3000,
    {
      root: { r: [k(0, 0), k(400, 5, "inOut"), k(2600, 5), k(3000, 0, "inOut")] },
      armR: {
        r: [k(0, 0), k(450, -80, "back"), k(900, -80), k(1100, -68, "inOut"), k(1300, -80, "inOut"), k(1700, -80), k(1900, -68, "inOut"), k(2100, -80, "inOut"), k(2600, -80), k(3000, 0, "inOut")],
      },
      pupils: { x: [k(0, 0), k(350, 4), k(2600, 4), k(3000, 0)], y: [k(0, 0), k(350, 2), k(2600, 2), k(3000, 0)] },
      tail: { r: swing(0, 3000, 3, 10) },
    },
    { faces: faces([0, face("wide", "o")], [500, face("open", "grin")], [2600, rest]), pose: 1200 },
  ),
  // Level 1: a quick clap.
  celebrate1: clip(
    1500,
    {
      armL: { r: [k(0, 0), k(250, -64, "out"), k(400, -78, "in"), k(550, -60, "out"), k(700, -78, "in"), k(850, -60, "out"), k(1000, -78, "in"), k(1500, 0, "inOut")] },
      armR: { r: [k(0, 0), k(250, 64, "out"), k(400, 78, "in"), k(550, 60, "out"), k(700, 78, "in"), k(850, 60, "out"), k(1000, 78, "in"), k(1500, 0, "inOut")] },
      body: { y: [k(0, 0), k(400, -3), k(700, 0), k(1000, -3), k(1300, 0)] },
    },
    { faces: faces([0, happy]), pose: 400 },
  ),
  // Level 2: the jumping celebration from the spec, arms up.
  celebrate2: clip(
    2500,
    merge(hops([[100, 460, 26], [900, 460, 26]]), armsUp(250, 1700, 2300), {
      tail: { r: swing(0, 2400, 4, 16) },
    }),
    { faces: faces([0, happy]), pose: 450 },
  ),
  // Level 3: a big jump with a somersault, arms up, confetti.
  celebrate3: clip(
    3500,
    merge(hops([[150, 760, 42], [1500, 420, 18], [2300, 420, 18]]), armsUp(200, 3000, 3400), {
      spin: { r: [k(0, 0), k(240, 0), k(1000, -360, "inOut"), k(3500, -360)] },
      tail: { r: swing(0, 3400, 6, 18) },
    }),
    { faces: faces([0, happy]), pose: 2100, confetti: true },
  ),
  // First miss: an encouraging point and nod ("you can do it").
  encourage: clip(
    2000,
    merge(nods(300, 1500, 2, 4), {
      armR: { r: [k(0, 0), k(350, -95, "back"), k(650, -85, "inOut"), k(900, -95, "inOut"), k(1500, -95), k(2000, 0, "inOut")] },
    }),
    { faces: faces([0, face("open", "grin")], [1200, rest]), pose: 700 },
  ),
  // Second miss: thoughtful chin scratching, eyes up, head tilted.
  hint: clip(
    3000,
    {
      armR: { r: [k(0, 0), k(450, 152, "inOut"), ...swing(450, 2400, 5, 5, 152).slice(1), k(3000, 0, "inOut")] },
      head: { r: [k(0, 0), k(450, -7, "inOut"), k(2500, -7), k(3000, 0, "inOut")] },
      pupils: { x: [k(0, 0), k(400, -3), k(2400, -3), k(3000, 0)], y: [k(0, 0), k(400, -4), k(2400, -4), k(3000, 0)] },
    },
    { faces: faces([0, face("open", "flat")], [2400, face("open", "grin")]), pose: 1200 },
  ),
  // Third miss: a calm self-hug and slow sway.
  support: clip(
    4000,
    {
      armL: { r: [k(0, 0), k(700, -62, "inOut"), k(3300, -62), k(4000, 0, "inOut")] },
      armR: { r: [k(0, 0), k(700, 62, "inOut"), k(3300, 62), k(4000, 0, "inOut")] },
      root: { r: [k(0, 0), k(1000, 3, "inOut"), k(2000, -3, "inOut"), k(3000, 3, "inOut"), k(4000, 0, "inOut")] },
      tail: { r: [k(0, 0), k(1500, -12, "inOut"), k(3500, -12), k(4000, 0, "inOut")] },
    },
    { faces: faces([0, face("open", "soft")], [1200, face("closed", "soft")], [3000, rest]), pose: 1600 },
  ),
  // 30 s without a touch: swings like on a vine and waves.
  attention: clip(
    2000,
    {
      root: { r: swing(0, 1900, 2, 9) },
      armR: { r: [k(0, 0), k(300, -155, "back"), ...swing(300, 1600, 3, 14, -155).slice(1), k(2000, 0, "inOut")] },
      tail: { r: swing(0, 1900, 3, 14) },
    },
    { faces: faces([0, face("wide", "grin")], [700, happy]), pose: 600 },
  ),
};

const beaker: Rig = { id: "beaker", viewBox: "0 0 200 200", Art, clips, gesture, face: rest };

export default beaker;
