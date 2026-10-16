/**
 * Newton the Elephant: the patient math mentor in a graduation cap (spec: "Uses trunk to count,
 * draw shapes in dirt, and solve puzzles"). Slow, thoughtful movements and trunk gestures: he
 * sways his trunk when idle, counts with it, nods his approval, raises it for a first-try answer
 * and tosses his cap for a mastered skill.
 */

import { PALETTE } from "../../palette";
import type { Clip } from "../clip";
import { Cheek, Eye, INK, line, Mouth, Part, Shadow, Shine, thin, WHITE } from "../kit";
import { breath, clip, face, faces, hops, k, merge, nods, swing } from "../moves";
import type { ArtProps, Rig } from "../types";

const SKIN = PALETTE.sky;
const EAR = PALETTE.lavender;

function Ear({ side }: { side: -1 | 1 }) {
  const cx = 100 + side * 56;
  return (
    <Part id={side < 0 ? "earL" : "earR"} at={[100 + side * 30, 74]}>
      <path
        d={`M ${100 + side * 30},${46} C ${100 + side * 92},${30} ${100 + side * 96},${112} ${100 + side * 34},${108} Z`}
        fill={SKIN}
        {...line}
      />
      <path
        d={`M ${100 + side * 36},${56} C ${100 + side * 80},${46} ${100 + side * 82},${100} ${100 + side * 38},${98} Z`}
        fill={EAR}
      />
      <path d={`M ${cx - side * 4},${66} Q ${cx + side * 8},${76} ${cx},${90}`} fill="none" {...thin} opacity={0.35} />
    </Part>
  );
}

function Leg({ x }: { x: number }) {
  return (
    <g>
      <rect x={x - 14} y={148} width={28} height={37} rx={12} fill={SKIN} {...line} />
      {[-7, 0, 7].map((dx) => (
        <path key={dx} d={`M ${x + dx - 3},${183} Q ${x + dx},${176} ${x + dx + 3},${183}`} fill={WHITE} {...thin} />
      ))}
    </g>
  );
}

function Arm({ side }: { side: -1 | 1 }) {
  const sx = 100 + side * 34;
  return (
    <Part id={side < 0 ? "armL" : "armR"} at={[sx, 130]}>
      <path d={`M ${sx},${130} Q ${sx + side * 12},${148} ${sx + side * 8},${164}`} fill="none" stroke={INK} strokeWidth={24} strokeLinecap="round" />
      <path d={`M ${sx},${130} Q ${sx + side * 12},${148} ${sx + side * 8},${164}`} fill="none" stroke={SKIN} strokeWidth={15} strokeLinecap="round" />
    </Part>
  );
}

function Art({ face: f, uid }: ArtProps) {
  return (
    <g>
      <Shadow rx={50} />
      <Part id="root" at={[100, 186]}>
        <Leg x={80} />
        <Leg x={120} />
        <Part id="body" at={[100, 182]}>
          <ellipse cx={100} cy={146} rx={42} ry={34} fill={SKIN} {...line} />
          <ellipse cx={100} cy={156} rx={25} ry={19} fill={WHITE} opacity={0.32} />
        </Part>
        <Arm side={-1} />
        <Arm side={1} />
        <Part id="head" at={[100, 120]}>
          <Ear side={-1} />
          <Ear side={1} />
          <ellipse cx={100} cy={78} rx={46} ry={42} fill={SKIN} {...line} />
          <Shine cx={80} cy={54} rx={15} ry={8} />
          <Cheek cx={66} cy={92} />
          <Cheek cx={134} cy={92} />
          <Mouth cx={100} cy={109} w={42} face={f} />
          {/* tusks */}
          <path d="M 87,103 Q 77,112 85,120 Q 89,112 93,106 Z" fill={WHITE} {...thin} />
          <path d="M 113,103 Q 123,112 115,120 Q 111,112 107,106 Z" fill={WHITE} {...thin} />
          <Eye cx={80} cy={69} r={12.5} face={f} uid={uid} name="l" lid={SKIN} />
          <Eye cx={120} cy={69} r={12.5} face={f} uid={uid} name="r" lid={SKIN} />
          <Part id="trunk" at={[100, 92]}>
            <path d="M 100,90 L 100,112" stroke={INK} strokeWidth={27} strokeLinecap="round" />
            <Part id="trunkTip" at={[100, 112]}>
              <path d="M 100,112 Q 100,129 112,132 Q 123,133 123,122" fill="none" stroke={INK} strokeWidth={23} strokeLinecap="round" />
              <path d="M 100,112 Q 100,129 112,132 Q 123,133 123,122" fill="none" stroke={SKIN} strokeWidth={14} strokeLinecap="round" />
              <path d="M 93,122 Q 100,126 106,121" fill="none" {...thin} opacity={0.5} />
              <ellipse cx={123} cy={120} rx={3.6} ry={2.2} fill={INK} />
            </Part>
            <path d="M 100,90 L 100,112" stroke={SKIN} strokeWidth={18} strokeLinecap="round" />
            <path d="M 93,99 Q 100,102 107,99" fill="none" {...thin} opacity={0.5} />
            <path d="M 93,107 Q 100,110 107,107" fill="none" {...thin} opacity={0.5} />
          </Part>
          {/* graduation cap */}
          <Part id="cap" at={[100, 38]}>
            <path d="M 72,46 Q 72,30 100,30 Q 128,30 128,46 Q 100,39 72,46 Z" fill={INK} {...line} strokeWidth={3} />
            <path d="M 50,30 L 100,13 L 150,30 L 100,47 Z" fill={INK} {...line} strokeWidth={3} />
            <path d="M 62,30 L 100,18 L 138,30" fill="none" stroke={PALETTE.purple} strokeWidth={2.5} strokeLinecap="round" opacity={0.8} />
            <Part id="tassel" at={[100, 30]}>
              <path d="M 100,30 Q 128,27 138,33 L 138,50" fill="none" stroke={PALETTE.golden} strokeWidth={3.5} strokeLinecap="round" />
              <rect x={133} y={48} width={10} height={15} rx={4} fill={PALETTE.golden} {...thin} />
            </Part>
            <circle cx={100} cy={30} r={3.5} fill={PALETTE.golden} />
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
  merge(breath(0.03, 2), {
    trunk: { r: [k(0, 0), k(1000, 2.5, "inOut"), k(2000, 0, "inOut")] },
    earL: { r: [k(0, 0), k(1000, 2, "inOut"), k(2000, 0, "inOut")] },
    earR: { r: [k(0, 0), k(1000, -2, "inOut"), k(2000, 0, "inOut")] },
    tassel: { r: [k(0, 0), k(1000, 3, "inOut"), k(2000, 0, "inOut")] },
  }),
  { loop: true },
);

/** Idle gesture: the slow trunk sway from the spec. */
const gesture: Clip = clip(2600, {
  trunk: { r: [k(0, 0), k(700, 10, "inOut"), k(1500, -8, "inOut"), k(2100, 3, "inOut"), k(2600, 0, "inOut")] },
  trunkTip: { r: [k(0, 0), k(800, -12, "inOut"), k(1600, 10, "inOut"), k(2600, 0, "inOut")] },
  head: { r: [k(0, 0), k(800, 2, "inOut"), k(1600, -2, "inOut"), k(2600, 0, "inOut")] },
});

const clips: Rig["clips"] = {
  idle,
  // A greeting with the trunk raised and waving, ears flapping.
  welcome: clip(
    2000,
    {
      trunk: { r: [k(0, 0), k(420, -62, "back"), k(1600, -62), k(2000, 0, "inOut")] },
      trunkTip: { r: [k(0, 0), k(420, 25, "back"), ...swing(420, 1600, 3, 14, 25).slice(1), k(2000, 0, "inOut")] },
      earL: { r: swing(0, 2000, 3, 9) },
      earR: { r: swing(0, 2000, 3, -9) },
      head: { r: [k(0, 0), k(400, -5, "inOut"), k(1700, -5), k(2000, 0, "inOut")] },
    },
    { faces: faces([0, rest], [250, happy], [1750, rest]), pose: 900 },
  ),
  // Counts with the trunk: points at the board and taps three times, eyes following.
  demonstrate: clip(
    3000,
    merge(
      {
        trunk: { r: [k(0, 0), k(450, -24, "inOut"), k(2600, -24), k(3000, 0, "inOut")] },
        trunkTip: {
          r: [k(0, 0), k(450, -22, "inOut"), k(750, -4, "inOut"), k(950, -22, "out"), k(1350, -4, "inOut"), k(1550, -22, "out"), k(1950, -4, "inOut"), k(2150, -22, "out"), k(3000, 0, "inOut")],
        },
        pupils: { x: [k(0, 0), k(400, 3.5, "inOut"), k(2600, 3.5), k(3000, 0, "inOut")], y: [k(0, 0), k(400, 3, "inOut"), k(2600, 3), k(3000, 0, "inOut")] },
      },
      nods(650, 2250, 3, 3),
    ),
    { faces: faces([0, face("open", "soft")], [2400, rest]), pose: 1000 },
  ),
  // Level 1: the approving nod.
  celebrate1: clip(
    1500,
    merge(nods(100, 1300, 2, 6), {
      trunk: { r: [k(0, 0), k(300, -14, "back"), k(1200, -14), k(1500, 0, "inOut")] },
    }),
    { faces: faces([0, face("happy", "smile")]), pose: 450 },
  ),
  // Level 2: trunk raised in approval and a little hop.
  celebrate2: clip(
    2500,
    merge(hops([[150, 420, 12]]), {
      trunk: { r: [k(0, 0), k(380, -80, "back"), k(2100, -80), k(2500, 0, "inOut")] },
      trunkTip: { r: [k(0, 0), k(380, 40, "back"), ...swing(380, 2100, 2, 10, 40).slice(1), k(2500, 0, "inOut")] },
      earL: { r: swing(0, 2400, 4, 10) },
      earR: { r: swing(0, 2400, 4, -10) },
    }),
    { faces: faces([0, happy]), pose: 600 },
  ),
  // Level 3: the graduation cap toss and catch, both arms up, confetti.
  celebrate3: clip(
    3500,
    merge(hops([[250, 460, 16], [1500, 460, 16]]), {
      cap: {
        y: [k(0, 0), k(500, -46, "out"), k(1050, 0, "bounce"), k(2500, 0), k(2750, -4, "out"), k(2950, 0, "in")],
        r: [k(0, 0), k(1050, -360, "out"), k(2500, -360), k(2650, -372, "inOut"), k(2950, -360, "inOut")],
      },
      tassel: { r: [k(0, 0), k(1100, 0), ...swing(1100, 2200, 3, 16).slice(1)] },
      armL: { r: [k(0, 0), k(300, 125, "back"), k(3100, 125), k(3500, 0, "inOut")] },
      armR: { r: [k(0, 0), k(300, -125, "back"), k(3100, -125), k(3500, 0, "inOut")] },
      trunk: { r: [k(0, 0), k(350, -80, "back"), k(3100, -80), k(3500, 0, "inOut")] },
      trunkTip: { r: [k(0, 0), k(350, 40, "back"), ...swing(350, 3100, 4, 10, 40).slice(1), k(3500, 0, "inOut")] },
      earL: { r: swing(0, 3400, 6, 10) },
      earR: { r: swing(0, 3400, 6, -10) },
    }),
    { faces: faces([0, happy]), pose: 1300, confetti: true },
  ),
  // First miss: a kind tilt and nod, trunk curling towards the child.
  encourage: clip(
    2000,
    merge(nods(300, 1500, 1, 4), {
      head: { r: [k(0, 0), k(450, 7, "inOut"), k(1600, 7), k(2000, 0, "inOut")] },
      trunkTip: { r: [k(0, 0), k(500, -28, "inOut"), k(1600, -28), k(2000, 0, "inOut")] },
      armL: { r: [k(0, 0), k(500, 20, "inOut"), k(1600, 20), k(2000, 0, "inOut")] },
    }),
    { faces: faces([0, face("open", "smile")], [400, face("open", "soft")]), pose: 900 },
  ),
  // Second miss: a gentle trunk tap on the number, twice, looking where he taps.
  hint: clip(
    3000,
    {
      trunk: { r: [k(0, 0), k(500, -32, "inOut"), k(2600, -32), k(3000, 0, "inOut")] },
      trunkTip: { r: [k(0, 0), k(500, -18, "inOut"), k(900, 2, "inOut"), k(1100, -18, "out"), k(1600, 2, "inOut"), k(1800, -18, "out"), k(3000, 0, "inOut")] },
      pupils: { x: [k(0, 0), k(400, 4, "inOut"), k(2600, 4), k(3000, 0, "inOut")], y: [k(0, 0), k(400, 3.5, "inOut"), k(2600, 3.5), k(3000, 0, "inOut")] },
      head: { r: [k(0, 0), k(500, 5, "inOut"), k(2600, 5), k(3000, 0, "inOut")] },
    },
    { faces: faces([0, face("open", "flat")], [2200, rest]), pose: 1100 },
  ),
  // Third miss: one long, slow breath together, eyes closed, ears soft.
  support: clip(
    4000,
    {
      body: { sy: [k(0, 1), k(1800, 1.07, "inOut"), k(3600, 1, "inOut")], sx: [k(0, 1), k(1800, 1.03, "inOut"), k(3600, 1, "inOut")] },
      head: { y: [k(0, 0), k(1800, -5, "inOut"), k(3600, 0, "inOut")] },
      earL: { r: [k(0, 0), k(900, -7, "inOut"), k(3300, -7), k(4000, 0, "inOut")] },
      earR: { r: [k(0, 0), k(900, 7, "inOut"), k(3300, 7), k(4000, 0, "inOut")] },
      trunkTip: { r: [k(0, 0), k(1200, 16, "inOut"), k(3200, 16), k(4000, 0, "inOut")] },
    },
    { faces: faces([0, face("closed", "soft")], [3200, face("open", "smile")]), pose: 1800 },
  ),
  // 30 s without a touch: a big ear flap and a trunk wave, eyes wide.
  attention: clip(
    2000,
    merge(hops([[100, 360, 8]]), {
      earL: { r: swing(0, 1900, 3, 15) },
      earR: { r: swing(0, 1900, 3, -15) },
      trunk: { r: [k(0, 0), k(300, -62, "back"), k(1700, -62), k(2000, 0, "inOut")] },
      trunkTip: { r: [k(0, 0), ...swing(300, 1700, 3, 18, 25), k(2000, 0, "inOut")] },
    }),
    { faces: faces([0, face("wide", "o")], [600, face("open", "grin")]), pose: 700 },
  ),
};

const newton: Rig = { id: "newton", viewBox: "0 0 200 200", Art, clips, gesture, face: rest };

export default newton;
