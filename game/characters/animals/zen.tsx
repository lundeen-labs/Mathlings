/**
 * Zen the Sloth: the calm meditation guide hanging from a branch (spec: "Slow, meditative
 * movements ... Teaches breathing techniques, patience, and focused attention"). Every move is
 * slow. He sways gently from his branch, closes his eyes when idle, shows a slow breath in and out,
 * and offers one long breath together after a third miss.
 */

import { PALETTE } from "../../palette";
import type { Clip } from "../clip";
import { Cheek, Eye, INK, line, Mouth, Part, Shadow, Shine, thin, WHITE } from "../kit";
import { clip, face, faces, k, merge, nods, swing } from "../moves";
import type { ArtProps, Rig } from "../types";

const FUR = PALETTE.peach;
const MASK = PALETTE.bark;

function limb(d: string, width: number) {
  return (
    <>
      <path d={d} fill="none" stroke={INK} strokeWidth={width + 9} strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={FUR} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
    </>
  );
}

function Claws({ x, y, up = false }: { x: number; y: number; up?: boolean }) {
  const dy = up ? -7 : 7;
  return (
    <g fill="none" stroke={MASK} strokeWidth={3.2} strokeLinecap="round">
      {[-5, 0, 5].map((dx) => (
        <path key={dx} d={`M ${x + dx},${y} q ${up ? 3 : 2},${dy} ${up ? 6 : 0},${dy * 1.3}`} />
      ))}
    </g>
  );
}

function Art({ face: f, uid }: ArtProps) {
  return (
    <g>
      <Shadow rx={38} y={192} />
      {/* the branch */}
      <path d="M 4,32 Q 100,20 196,28" fill="none" stroke={INK} strokeWidth={17} strokeLinecap="round" />
      <path d="M 4,32 Q 100,20 196,28" fill="none" stroke={PALETTE.bark} strokeWidth={9} strokeLinecap="round" />
      <path d="M 150,28 Q 160,46 150,60 Q 140,46 150,28 Z" fill={PALETTE.canopy} {...thin} />
      <path d="M 166,28 Q 182,40 178,56 Q 164,44 166,28 Z" fill={PALETTE.mint} {...thin} />
      <path d="M 26,30 Q 16,46 24,58 Q 34,46 26,30 Z" fill={PALETTE.mint} {...thin} />
      <Part id="root" at={[72, 30]}>
        <Part id="armL" at={[80, 104]}>
          {limb("M 82,104 Q 66,70 72,34", 13)}
          <Claws x={72} y={26} up />
        </Part>
        <Part id="legL" at={[90, 160]}>
          {limb("M 90,160 Q 84,172 86,180", 13)}
          <Claws x={86} y={186} />
        </Part>
        <Part id="legR" at={[110, 160]}>
          {limb("M 110,160 Q 118,170 116,180", 13)}
          <Claws x={116} y={186} />
        </Part>
        <Part id="body" at={[100, 150]}>
          <ellipse cx={100} cy={138} rx={33} ry={36} fill={FUR} {...line} />
          <ellipse cx={100} cy={146} rx={20} ry={22} fill={WHITE} opacity={0.4} />
          <g fill="none" stroke={MASK} strokeWidth={2.2} strokeLinecap="round" opacity={0.35}>
            <path d="M 76,124 l 4,5 l 4,-5" />
            <path d="M 116,128 l 4,5 l 4,-5" />
            <path d="M 80,152 l 4,5 l 4,-5" />
          </g>
        </Part>
        <Part id="armR" at={[122, 110]}>
          {limb("M 122,110 Q 136,128 130,148", 13)}
          <Claws x={130} y={154} />
        </Part>
        <Part id="head" at={[100, 112]}>
          <path d="M 88,52 Q 92,44 98,51 Q 102,42 108,52" fill={FUR} {...line} />
          <ellipse cx={100} cy={84} rx={38} ry={33} fill={FUR} {...line} />
          <Shine cx={80} cy={64} rx={11} ry={6} />
          <ellipse cx={100} cy={89} rx={30} ry={24} fill={WHITE} opacity={0.55} />
          <path d="M 96,80 Q 88,73 76,79 Q 63,87 69,97 Q 80,102 92,95 Q 99,88 96,80 Z" fill={MASK} />
          <path d="M 104,80 Q 112,73 124,79 Q 137,87 131,97 Q 120,102 108,95 Q 101,88 104,80 Z" fill={MASK} />
          <Cheek cx={72} cy={102} r={5.5} />
          <Cheek cx={128} cy={102} r={5.5} />
          <ellipse cx={100} cy={97} rx={6} ry={4.2} fill={MASK} />
          <Mouth cx={100} cy={104} w={20} face={f} />
          <Eye cx={84} cy={86} r={8.5} face={f} uid={uid} name="l" lid={MASK} arc={WHITE} />
          <Eye cx={116} cy={86} r={8.5} face={f} uid={uid} name="r" lid={MASK} arc={WHITE} />
        </Part>
      </Part>
    </g>
  );
}

const rest = face("open", "soft");
const calmFace = face("closed", "soft");
const happy = face("happy", "smile");

/** One slow breath: the body swells for `inhale` ms and settles over `exhale` ms. */
const slowBreath = (t0: number, inhale: number, exhale: number, amount = 0.08) => ({
  body: {
    sy: [k(0, 1), k(t0, 1), k(t0 + inhale, 1 + amount, "inOut"), k(t0 + inhale + exhale, 1, "inOut")],
    sx: [k(0, 1), k(t0, 1), k(t0 + inhale, 1 + amount * 0.5, "inOut"), k(t0 + inhale + exhale, 1, "inOut")],
  },
  head: { y: [k(0, 0), k(t0, 0), k(t0 + inhale, -4, "inOut"), k(t0 + inhale + exhale, 0, "inOut")] },
});

const idle: Clip = clip(
  2000,
  merge(slowBreath(0, 1000, 1000, 0.03), {
    root: { r: [k(0, 0), k(1000, 1.5, "inOut"), k(2000, 0, "inOut")] },
  }),
  { loop: true },
);

/** Idle gesture: a slow, peaceful close of the eyes and a smile. */
const gesture: Clip = clip(
  3200,
  { head: { r: [k(0, 0), k(1200, 5, "inOut"), k(2400, 5), k(3200, 0, "inOut")] } },
  { faces: faces([0, rest], [500, calmFace], [2500, face("open", "smile")]) },
);

const clips: Rig["clips"] = {
  idle,
  // A slow, friendly wave.
  welcome: clip(
    2000,
    {
      armR: { r: [k(0, 0), k(800, -120, "inOut"), k(1300, -100, "inOut"), k(1600, -120, "inOut"), k(2000, 0, "inOut")] },
      head: { r: [k(0, 0), k(800, -5, "inOut"), k(1700, -5), k(2000, 0, "inOut")] },
    },
    { faces: faces([0, rest], [600, happy], [1800, rest]), pose: 1000 },
  ),
  // Shows the breath: a slow breath in as his arm rises, and out as it falls, eyes closed.
  demonstrate: clip(
    3000,
    merge(slowBreath(100, 1300, 1400, 0.1), {
      armR: { r: [k(0, 0), k(100, 0), k(1400, -45, "inOut"), k(2800, 0, "inOut")] },
    }),
    { faces: faces([0, rest], [300, calmFace], [2700, face("open", "smile")]), pose: 1400 },
  ),
  // Level 1: a slow smile and nod.
  celebrate1: clip(1500, nods(200, 1300, 1, 4), { faces: faces([0, happy]), pose: 700 }),
  // Level 2: a slow wave and a gentle swing on the branch.
  celebrate2: clip(
    2500,
    {
      root: { r: swing(0, 2500, 1, 6) },
      armR: { r: [k(0, 0), k(700, -120, "inOut"), k(1900, -120), k(2500, 0, "inOut")] },
      legL: { r: [k(0, 0), k(700, 10, "inOut"), k(1900, 10), k(2500, 0, "inOut")] },
      legR: { r: [k(0, 0), k(700, -10, "inOut"), k(1900, -10), k(2500, 0, "inOut")] },
    },
    { faces: faces([0, happy]), pose: 900 },
  ),
  // Level 3: a big, slow swing with both legs kicking, an arm up, and confetti.
  celebrate3: clip(
    3500,
    {
      root: { r: swing(0, 3500, 2, 12) },
      armR: { r: [k(0, 0), k(700, -140, "inOut"), k(3000, -140), k(3500, 0, "inOut")] },
      legL: { r: swing(0, 3400, 3, 14) },
      legR: { r: swing(0, 3400, 3, -14) },
    },
    { faces: faces([0, face("happy", "grin")]), pose: 900, confetti: true },
  ),
  // First miss: a slow, kind nod with eyes closed, "take your time".
  encourage: clip(2000, nods(200, 1800, 1, 5, 3), { faces: faces([0, happy], [1600, rest]), pose: 1000 }),
  // Second miss: a slow point and a thoughtful tilt.
  hint: clip(
    3000,
    {
      armR: { r: [k(0, 0), k(1000, -80, "inOut"), k(2400, -80), k(3000, 0, "inOut")] },
      head: { r: [k(0, 0), k(1000, 7, "inOut"), k(2400, 7), k(3000, 0, "inOut")] },
      pupils: { x: [k(0, 0), k(900, 2.5, "inOut"), k(2400, 2.5), k(3000, 0)], y: [k(0, 0), k(900, 2, "inOut"), k(2400, 2), k(3000, 0)] },
    },
    { faces: faces([0, rest], [1000, face("open", "smile")]), pose: 1500 },
  ),
  // Third miss: one long breath together, 2 s in and 2 s out, hand on heart.
  support: clip(
    4000,
    merge(slowBreath(0, 2000, 2000, 0.12), {
      armR: { r: [k(0, 0), k(900, 55, "inOut"), k(3300, 55), k(4000, 0, "inOut")] },
    }),
    { faces: faces([0, calmFace], [3500, face("open", "smile")]), pose: 2000 },
  ),
  // 30 s without a touch: a slow wave and a bigger sway.
  attention: clip(
    2000,
    {
      root: { r: swing(0, 2000, 1, 8) },
      armR: { r: [k(0, 0), k(600, -125, "inOut"), k(1000, -105, "inOut"), k(1400, -125, "inOut"), k(2000, 0, "inOut")] },
    },
    { faces: faces([0, face("open", "smile")], [500, happy]), pose: 600 },
  ),
};

const zen: Rig = { id: "zen", viewBox: "0 0 200 200", Art, clips, gesture, face: rest };

export default zen;
