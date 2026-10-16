/**
 * Atlas the Gorilla: the gentle giant (spec: "Powerful but careful movements ... shows safe
 * movement"). He pats his chest softly when idle, lifts a bamboo bundle slowly and carefully to
 * show how, flexes for a first-try answer and drums his chest for a mastered skill. His arms have
 * an elbow, so every move bends naturally.
 */

import { PALETTE } from "../../palette";
import type { Clip } from "../clip";
import { Cheek, Eye, INK, line, Mouth, Part, Shadow, Shine, thin, WHITE } from "../kit";
import { breath, clip, face, faces, hops, k, merge, nods, swing } from "../moves";
import type { ArtProps, Rig } from "../types";

const FUR = PALETTE.purple;
const SKIN = PALETTE.peach;

function limb(d: string, width: number, fill = FUR) {
  return (
    <>
      <path d={d} fill="none" stroke={INK} strokeWidth={width + 9} strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={fill} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
    </>
  );
}

function Arm({ side }: { side: -1 | 1 }) {
  const sx = 100 + side * 38;
  const ex = sx + side * 8;
  const s = side < 0 ? "L" : "R";
  return (
    <Part id={`arm${s}`} at={[sx, 128]}>
      {limb(`M ${sx},${128} L ${ex},${152}`, 23)}
      <Part id={`fore${s}`} at={[ex, 152]}>
        {limb(`M ${ex},${152} L ${ex + side * 4},${168}`, 21)}
        <circle cx={ex + side * 4} cy={173} r={13} fill={SKIN} {...line} />
        <path d={`M ${ex + side * 4 - 7},${170} q 3,4 0,8 M ${ex + side * 4},${169} q 3,4 0,9 M ${ex + side * 4 + 7},${170} q 3,4 0,8`} fill="none" {...thin} opacity={0.55} />
      </Part>
    </Part>
  );
}

function Bundle() {
  return (
    <Part id="bundle" at={[100, 150]}>
      {[88, 100, 112].map((x) => (
        <g key={x}>
          <rect x={x - 6} y={124} width={12} height={52} rx={5} fill={PALETTE.mint} {...thin} />
          <path d={`M ${x - 6},${140} L ${x + 6},${140} M ${x - 6},${158} L ${x + 6},${158}`} stroke={PALETTE.canopy} strokeWidth={2.5} />
        </g>
      ))}
      <rect x={80} y={146} width={40} height={8} rx={3} fill={PALETTE.lemon} {...thin} />
    </Part>
  );
}

function Art({ face: f, uid }: ArtProps) {
  return (
    <g>
      <Shadow rx={58} />
      <Part id="root" at={[100, 186]}>
        {limb("M 84,166 L 82,178", 16)}
        {limb("M 116,166 L 118,178", 16)}
        <ellipse cx={78} cy={182} rx={15} ry={6.5} fill={SKIN} {...line} />
        <ellipse cx={122} cy={182} rx={15} ry={6.5} fill={SKIN} {...line} />
        <Part id="body" at={[100, 182]}>
          <path d="M 58,134 Q 100,110 142,134 Q 154,170 132,180 L 68,180 Q 46,170 58,134 Z" fill={FUR} {...line} />
          <path d="M 77,134 Q 89,126 100,135 Q 111,126 123,134 Q 127,158 100,167 Q 73,158 77,134 Z" fill={SKIN} />
          <path d="M 100,138 L 100,150" stroke={INK} strokeWidth={2.5} strokeLinecap="round" opacity={0.3} />
        </Part>
        <Bundle />
        <Arm side={-1} />
        <Arm side={1} />
        <Part id="head" at={[100, 122]}>
          <circle cx={59} cy={84} r={9.5} fill={SKIN} {...line} />
          <circle cx={141} cy={84} r={9.5} fill={SKIN} {...line} />
          <path d="M 59,88 C 56,62 70,50 86,46 Q 100,30 114,46 C 130,50 144,62 141,88 C 142,110 124,121 100,121 C 76,121 58,110 59,88 Z" fill={FUR} {...line} />
          <Shine cx={78} cy={60} rx={11} ry={6} />
          <path d="M 68,82 Q 66,60 86,62 Q 100,66 114,62 Q 134,60 132,82 Q 136,114 100,118 Q 64,114 68,82 Z" fill={SKIN} />
          <Cheek cx={74} cy={100} r={6.5} />
          <Cheek cx={126} cy={100} r={6.5} />
          <ellipse cx={100} cy={100} rx={24} ry={14} fill={WHITE} opacity={0.32} />
          <path d="M 90,93 Q 100,88 110,93 Q 112,99 106,100 Q 100,97 94,100 Q 88,99 90,93 Z" fill={FUR} opacity={0.55} />
          <ellipse cx={94} cy={96} rx={3.8} ry={2.8} fill={INK} />
          <ellipse cx={106} cy={96} rx={3.8} ry={2.8} fill={INK} />
          <Mouth cx={100} cy={107} w={24} face={f} />
          <Eye cx={86} cy={81} r={10} face={f} uid={uid} name="l" lid={SKIN} />
          <Eye cx={114} cy={81} r={10} face={f} uid={uid} name="r" lid={SKIN} />
          {/* the heavy brow */}
          <Part id="brow" at={[100, 66]}>
            <path d="M 64,72 Q 82,55 100,65 Q 118,55 136,72 Q 132,78 124,73 Q 110,67 100,72 Q 90,67 76,73 Q 68,78 64,72 Z" fill={FUR} {...thin} />
          </Part>
        </Part>
      </Part>
    </g>
  );
}

const rest = face("open", "smile");
const happy = face("happy", "grin");

/** Both fists at the chest (a hold or a hug). */
const hold = (tIn: number, tOut: number, end: number, depth = 95) => ({
  armL: { r: [k(0, 0), k(tIn, -25, "inOut"), k(tOut, -25), k(end, 0, "inOut")] },
  foreL: { r: [k(0, 0), k(tIn, -depth, "inOut"), k(tOut, -depth), k(end, 0, "inOut")] },
  armR: { r: [k(0, 0), k(tIn, 25, "inOut"), k(tOut, 25), k(end, 0, "inOut")] },
  foreR: { r: [k(0, 0), k(tIn, depth, "inOut"), k(tOut, depth), k(end, 0, "inOut")] },
});

const idle: Clip = clip(
  2000,
  merge(breath(0.04, 2), {
    armL: { r: [k(0, 0), k(1000, 2, "inOut"), k(2000, 0, "inOut")] },
    armR: { r: [k(0, 0), k(1000, -2, "inOut"), k(2000, 0, "inOut")] },
  }),
  { loop: true },
);

/** Idle gesture: a gentle chest pat. */
const gesture: Clip = clip(
  2400,
  {
    armR: { r: [k(0, 0), k(500, 25, "inOut"), k(1800, 25), k(2400, 0, "inOut")] },
    foreR: { r: [k(0, 0), k(500, 95, "inOut"), k(800, 78, "inOut"), k(1050, 95, "in"), k(1300, 78, "inOut"), k(1550, 95, "in"), k(1800, 95), k(2400, 0, "inOut")] },
  },
  { faces: faces([0, face("happy", "smile")], [2000, rest]) },
);

const clips: Rig["clips"] = {
  idle,
  // A big, slow wave beside his head and a nod.
  welcome: clip(
    2000,
    merge(nods(200, 1000, 1, 4), {
      armR: { r: [k(0, 0), k(500, -150, "inOut"), k(1600, -150), k(2000, 0, "inOut")] },
      foreR: { r: [k(0, 0), k(500, -20, "inOut"), ...swing(500, 1600, 2, 16, -20).slice(1), k(2000, 0, "inOut")] },
    }),
    { faces: faces([0, rest], [400, happy], [1800, rest]), pose: 900 },
  ),
  // The careful lift: bundles a ten of bamboo up from his feet to his chest, slowly, and sets it down.
  demonstrate: clip(
    3000,
    merge(hold(700, 2300, 2900), {
      bundle: {
        o: [k(0, 0), k(150, 1), k(2750, 1), k(2900, 0)],
        y: [k(0, 22), k(700, 22), k(1500, -6, "inOut"), k(2000, -6), k(2600, 22, "inOut")],
      },
      head: { y: [k(0, 0), k(500, 4, "inOut"), k(1500, 0, "inOut")] },
      pupils: { y: [k(0, 0), k(400, 4), k(1500, 1, "inOut"), k(2600, 4, "inOut"), k(3000, 0)] },
    }),
    { faces: faces([0, face("open", "soft")], [1500, face("open", "smile")]), pose: 1700 },
  ),
  // Level 1: a strong but gentle fist up and a nod.
  celebrate1: clip(
    1500,
    merge(nods(300, 1100, 1, 5), {
      armR: { r: [k(0, 0), k(350, -95, "back"), k(1150, -95), k(1500, 0, "inOut")] },
      foreR: { r: [k(0, 0), k(350, -70, "back"), k(1150, -70), k(1500, 0, "inOut")] },
    }),
    { faces: faces([0, happy]), pose: 600 },
  ),
  // Level 2: a happy flex with both arms and a small hop.
  celebrate2: clip(
    2500,
    merge(hops([[700, 360, 10]]), {
      armL: { r: [k(0, 0), k(400, 100, "back"), k(2100, 100), k(2500, 0, "inOut")] },
      foreL: { r: [k(0, 0), k(400, 80, "back"), ...swing(400, 2100, 3, 8, 80).slice(1), k(2500, 0, "inOut")] },
      armR: { r: [k(0, 0), k(400, -100, "back"), k(2100, -100), k(2500, 0, "inOut")] },
      foreR: { r: [k(0, 0), k(400, -80, "back"), ...swing(400, 2100, 3, 8, -80).slice(1), k(2500, 0, "inOut")] },
    }),
    { faces: faces([0, happy]), pose: 500 },
  ),
  // Level 3: a soft chest drum, a hop, then both arms up, confetti.
  celebrate3: clip(
    3500,
    merge(hops([[1900, 460, 18]]), {
      armL: { r: [k(0, 0), k(300, -25, "inOut"), k(1700, -25), k(2000, 150, "back"), k(3100, 150), k(3500, 0, "inOut")] },
      armR: { r: [k(0, 0), k(300, 25, "inOut"), k(1700, 25), k(2000, -150, "back"), k(3100, -150), k(3500, 0, "inOut")] },
      foreL: {
        r: [k(0, 0), k(300, -95), k(450, -75), k(600, -95), k(750, -75), k(900, -95), k(1050, -75), k(1200, -95), k(1350, -75), k(1500, -95), k(1700, -95), k(2000, 20, "back"), k(3100, 20), k(3500, 0, "inOut")],
      },
      foreR: {
        r: [k(0, 0), k(300, 75), k(450, 95), k(600, 75), k(750, 95), k(900, 75), k(1050, 95), k(1200, 75), k(1350, 95), k(1500, 75), k(1700, 95), k(2000, -20, "back"), k(3100, -20), k(3500, 0, "inOut")],
      },
    }),
    { faces: faces([0, face("happy", "open")], [1900, happy]), pose: 2500, confetti: true },
  ),
  // First miss: an open hand offered and a slow, kind nod.
  encourage: clip(
    2000,
    merge(nods(400, 1600, 1, 5), {
      armR: { r: [k(0, 0), k(500, -40, "inOut"), k(1600, -40), k(2000, 0, "inOut")] },
      foreR: { r: [k(0, 0), k(500, -45, "inOut"), k(1600, -45), k(2000, 0, "inOut")] },
    }),
    { faces: faces([0, face("open", "smile")]), pose: 900 },
  ),
  // Second miss: a careful point, head tilted, looking where he points.
  hint: clip(
    3000,
    {
      armR: { r: [k(0, 0), k(600, -80, "inOut"), k(2500, -80), k(3000, 0, "inOut")] },
      foreR: { r: [k(0, 0), k(600, -12, "inOut"), k(1100, -22, "inOut"), k(1500, -12, "inOut"), k(2500, -12), k(3000, 0, "inOut")] },
      head: { r: [k(0, 0), k(600, 6, "inOut"), k(2500, 6), k(3000, 0, "inOut")] },
      pupils: { x: [k(0, 0), k(500, 3.5), k(2500, 3.5), k(3000, 0)], y: [k(0, 0), k(500, 1.5), k(2500, 1.5), k(3000, 0)] },
    },
    { faces: faces([0, face("open", "soft")], [2400, rest]), pose: 1200 },
  ),
  // Third miss: a protective hug and one slow breath together.
  support: clip(
    4000,
    merge(hold(900, 3200, 4000, 90), {
      body: { sy: [k(0, 1), k(1800, 1.06, "inOut"), k(3600, 1, "inOut")] },
      head: { y: [k(0, 0), k(1800, -4, "inOut"), k(3600, 0, "inOut")] },
    }),
    { faces: faces([0, face("open", "soft")], [700, face("closed", "soft")], [3200, rest]), pose: 1800 },
  ),
  // 30 s without a touch: a bouncy knuckle-walk shuffle and a wave.
  attention: clip(
    2000,
    merge(hops([[100, 260, 7], [450, 260, 7], [800, 260, 7]], 0.08), {
      armR: { r: [k(0, 0), k(1000, 0), k(1300, -150, "back"), k(1800, -150), k(2000, 0, "inOut")] },
      foreR: { r: [k(0, 0), k(1300, -20, "back"), ...swing(1300, 1800, 1, 18, -20).slice(1), k(2000, 0, "inOut")] },
    }),
    { faces: faces([0, face("wide", "grin")], [1200, happy]), pose: 1500 },
  ),
};

const atlas: Rig = { id: "atlas", viewBox: "0 0 200 200", Art, clips, gesture, face: rest, base: { bundle: { o: 0 } } };

export default atlas;
