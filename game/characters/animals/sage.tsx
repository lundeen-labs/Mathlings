/**
 * Sage the Jaguar: the storyteller in reading glasses (spec: "Prowls through jungle libraries,
 * acts out character voices ... dramatic poses, book interactions"). She holds a storybook,
 * adjusts her glasses and swishes her tail when idle, opens the book to show how, bows like a
 * storyteller, prowls low and stalks to call a child back after a quiet spell, and pounces for a
 * mastered skill.
 */

import { PALETTE } from "../../palette";
import type { Clip } from "../clip";
import { Cheek, Eye, INK, line, Mouth, Part, Shadow, Shine, thin, WHITE } from "../kit";
import { breath, clip, face, faces, hops, k, merge, nods, swing } from "../moves";
import type { ArtProps, Rig } from "../types";

const FUR = PALETTE.golden;
const MUZZLE = PALETTE.peach;
const SPOT = PALETTE.bark;

function limb(d: string, width: number) {
  return (
    <>
      <path d={d} fill="none" stroke={INK} strokeWidth={width + 9} strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={FUR} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
    </>
  );
}

function Rosette({ x, y, r = 5 }: { x: number; y: number; r?: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill="none" stroke={SPOT} strokeWidth={2.4} strokeDasharray={`${r * 1.4} ${r * 0.6}`} />
      <circle cx={x} cy={y} r={r * 0.3} fill={SPOT} />
    </g>
  );
}

function Ear({ side }: { side: -1 | 1 }) {
  const cx = 100 + side * 34;
  return (
    <Part id={side < 0 ? "earL" : "earR"} at={[cx, 58]}>
      <circle cx={cx} cy={50} r={13} fill={FUR} {...line} />
      <circle cx={cx} cy={51} r={6.5} fill={SPOT} />
    </Part>
  );
}

function Paw({ side }: { side: -1 | 1 }) {
  const sx = 100 + side * 20;
  const hx = sx + side * 1;
  return (
    <Part id={side < 0 ? "armL" : "armR"} at={[sx, 130]}>
      {limb(`M ${sx},${130} L ${hx},${150}`, 12)}
      <circle cx={hx} cy={156} r={9} fill={FUR} {...line} />
      <path d={`M ${hx - 3},${160} l 0,-4 M ${hx + 3},${160} l 0,-4`} {...thin} />
    </Part>
  );
}

function Art({ face: f, uid }: ArtProps) {
  return (
    <g>
      <Shadow rx={52} />
      <Part id="root" at={[100, 186]}>
        <Part id="tail" at={[126, 176]}>
          {limb("M 126,178 C 160,182 172,160 166,136 C 162,122 168,112 178,113", 11)}
          <circle cx={179} cy={113} r={7} fill={SPOT} {...line} />
          <Rosette x={158} y={170} r={3.6} />
          <Rosette x={167} y={146} r={3.6} />
        </Part>
        <ellipse cx={80} cy={181} rx={15} ry={7} fill={FUR} {...line} />
        <ellipse cx={120} cy={181} rx={15} ry={7} fill={FUR} {...line} />
        <Part id="body" at={[100, 182]}>
          <path d="M 68,180 Q 60,140 78,124 Q 100,114 122,124 Q 140,140 132,180 Z" fill={FUR} {...line} />
          <path d="M 86,130 Q 100,124 114,130 Q 118,160 112,178 L 88,178 Q 82,160 86,130 Z" fill={MUZZLE} />
          <Rosette x={74} y={150} />
          <Rosette x={126} y={152} />
          <Rosette x={78} y={170} r={4} />
        </Part>
        {/* the storybook: closed, and open for reading */}
        <Part id="book" at={[100, 156]}>
          <rect x={80} y={138} width={40} height={32} rx={4} fill={PALETTE.purple} {...line} />
          <rect x={84} y={142} width={32} height={24} rx={2} fill="none" stroke={PALETTE.lavender} strokeWidth={2} />
          <path d={`M 112,138 L 112,176 L 108,172 L 104,176 L 104,138`} fill={PALETTE.coral} />
          <path d="M 94,150 L 106,150" stroke={PALETTE.golden} strokeWidth={3} strokeLinecap="round" />
        </Part>
        <Part id="bookOpen" at={[100, 156]}>
          <path d="M 100,146 Q 84,138 66,142 L 66,170 Q 84,166 100,174 Q 116,166 134,170 L 134,142 Q 116,138 100,146 Z" fill={PALETTE.purple} {...line} />
          <path d="M 100,148 Q 86,142 71,145 L 71,165 Q 86,162 100,169 Z" fill={WHITE} />
          <path d="M 100,148 Q 114,142 129,145 L 129,165 Q 114,162 100,169 Z" fill={WHITE} />
          <g stroke={INK} strokeWidth={1.8} strokeLinecap="round" opacity={0.4}>
            <path d="M 76,151 L 94,153 M 76,157 L 94,159 M 106,153 L 124,151 M 106,159 L 124,157" />
          </g>
          <path d="M 100,148 L 100,170" {...thin} />
        </Part>
        <Paw side={-1} />
        <Paw side={1} />
        <Part id="head" at={[100, 124]}>
          <Ear side={-1} />
          <Ear side={1} />
          <ellipse cx={100} cy={82} rx={45} ry={40} fill={FUR} {...line} />
          <Shine cx={78} cy={58} rx={12} ry={7} />
          <Rosette x={100} y={52} r={5.5} />
          <Rosette x={80} y={56} r={4} />
          <Rosette x={121} y={57} r={4} />
          <Rosette x={64} y={84} r={4.5} />
          <Rosette x={136} y={84} r={4.5} />
          <ellipse cx={89} cy={103} rx={14} ry={11} fill={MUZZLE} />
          <ellipse cx={111} cy={103} rx={14} ry={11} fill={MUZZLE} />
          <ellipse cx={100} cy={110} rx={10} ry={7} fill={MUZZLE} />
          <Cheek cx={70} cy={98} r={6} />
          <Cheek cx={130} cy={98} r={6} />
          <g fill={INK} opacity={0.45}>
            <circle cx={84} cy={104} r={1.3} />
            <circle cx={88} cy={108} r={1.3} />
            <circle cx={116} cy={104} r={1.3} />
            <circle cx={112} cy={108} r={1.3} />
          </g>
          <Mouth cx={100} cy={104} w={22} face={f} />
          <path d="M 92,92 Q 100,88 108,92 Q 105,99 100,100 Q 95,99 92,92 Z" fill={PALETTE.lightRed} {...thin} />
          <Eye cx={82} cy={78} r={11.5} face={f} uid={uid} name="l" lid={FUR} />
          <Eye cx={118} cy={78} r={11.5} face={f} uid={uid} name="r" lid={FUR} />
          {/* reading glasses */}
          <Part id="glasses" at={[100, 78]}>
            <circle cx={82} cy={78} r={15.5} fill={PALETTE.sky} opacity={0.18} />
            <circle cx={118} cy={78} r={15.5} fill={PALETTE.sky} opacity={0.18} />
            <circle cx={82} cy={78} r={15.5} fill="none" stroke={INK} strokeWidth={3.5} />
            <circle cx={118} cy={78} r={15.5} fill="none" stroke={INK} strokeWidth={3.5} />
            <path d="M 97,77 Q 100,73 103,77 M 66,76 L 58,72 M 134,76 L 142,72" fill="none" stroke={INK} strokeWidth={3.5} strokeLinecap="round" />
            <path d="M 74,71 Q 78,67 84,68 M 110,71 Q 114,67 120,68" fill="none" stroke={WHITE} strokeWidth={2.2} strokeLinecap="round" />
          </Part>
        </Part>
      </Part>
    </g>
  );
}

const rest = face("open", "smile");
const happy = face("happy", "grin");

const openBook = (t0: number, t1: number) => ({
  book: { o: [k(0, 1), k(t0, 1), k(t0 + 1, 0), k(t1, 0), k(t1 + 1, 1)] },
  bookOpen: { o: [k(0, 0), k(t0, 0), k(t0 + 1, 1), k(t1, 1), k(t1 + 1, 0)], sx: [k(0, 0.5), k(t0, 0.5), k(t0 + 220, 1, "back"), k(t1 - 200, 1), k(t1, 0.5, "in")] },
});

const idle: Clip = clip(
  2000,
  merge(breath(0.03, 2), {
    tail: { r: [k(0, 0), k(1000, -5, "inOut"), k(2000, 0, "inOut")] },
  }),
  { loop: true },
);

/** Idle gesture: a paw to the chin, a nudge of the glasses and a tail swish. */
const gesture: Clip = clip(2400, {
  armR: { r: [k(0, 0), k(450, 145, "inOut"), k(1300, 145), k(1800, 0, "inOut")] },
  glasses: { y: [k(0, 0), k(600, 0), k(750, -4, "out"), k(950, 0, "back")] },
  tail: { r: [k(0, 0), k(800, 0), ...swing(800, 2400, 2, 12).slice(1)] },
});

const clips: Rig["clips"] = {
  idle,
  // The storyteller's bow with a paw flourish.
  welcome: clip(
    2000,
    {
      head: { y: [k(0, 0), k(500, 9, "inOut"), k(1100, 9), k(1500, 0, "inOut")], r: [k(0, 0), k(500, 6, "inOut"), k(1100, 6), k(1500, 0, "inOut")] },
      armR: { r: [k(0, 0), k(400, -120, "back"), k(800, -100, "inOut"), k(1200, -120, "inOut"), k(1700, -120), k(2000, 0, "inOut")] },
      tail: { r: swing(0, 2000, 2, 10) },
    },
    { faces: faces([0, face("open", "smile")], [400, face("happy", "smile")], [1500, face("open", "grin")]), pose: 800 },
  ),
  // Opens the storybook and reads along, eyes moving across the page.
  demonstrate: clip(
    3000,
    merge(openBook(300, 2700), {
      pupils: { y: [k(0, 0), k(300, 4), k(2700, 4), k(3000, 0)], x: [k(0, 0), k(500, -3), k(1100, 3, "inOut"), k(1300, -3, "inOut"), k(1900, 3, "inOut"), k(2100, -3, "inOut"), k(2600, 2, "inOut"), k(3000, 0)] },
      head: { y: [k(0, 0), k(400, 4, "inOut"), k(2600, 4), k(3000, 0, "inOut")] },
      earL: { r: [k(0, 0), k(1500, 0), k(1600, -10, "out"), k(1800, 0, "inOut")] },
    }),
    { faces: faces([0, rest], [500, face("open", "talk")], [2600, rest]), pose: 1500 },
  ),
  // Level 1: a smile, a nod and a tail flick.
  celebrate1: clip(
    1500,
    merge(nods(100, 900, 1, 5), { tail: { r: [k(0, 0), k(300, -22, "back"), k(800, 6, "inOut"), k(1300, 0, "inOut")] } }),
    { faces: faces([0, happy]), pose: 400 },
  ),
  // Level 2: a grand storyteller bow with both paws flourishing.
  celebrate2: clip(
    2500,
    {
      head: { y: [k(0, 0), k(700, 10, "inOut"), k(1400, 10), k(1800, 0, "inOut")], r: [k(0, 0), k(700, -6, "inOut"), k(1400, -6), k(1800, 0, "inOut")] },
      armL: { r: [k(0, 0), k(400, 110, "back"), k(2000, 110), k(2400, 0, "inOut")] },
      armR: { r: [k(0, 0), k(400, -110, "back"), k(2000, -110), k(2400, 0, "inOut")] },
      tail: { r: swing(0, 2400, 3, 14) },
    },
    { faces: faces([0, happy]), pose: 900 },
  ),
  // Level 3: the pouncing celebration and a happy roar, confetti.
  celebrate3: clip(
    3500,
    merge(hops([[200, 640, 36], [1300, 460, 18]], 0.16), {
      armL: { r: [k(0, 0), k(250, 140, "back"), k(3000, 140), k(3400, 0, "inOut")] },
      armR: { r: [k(0, 0), k(250, -140, "back"), k(3000, -140), k(3400, 0, "inOut")] },
      tail: { r: swing(0, 3400, 5, 18) },
      earL: { sy: [k(0, 1), k(300, 1.2, "back"), k(3000, 1.2), k(3400, 1)] },
      earR: { sy: [k(0, 1), k(300, 1.2, "back"), k(3000, 1.2), k(3400, 1)] },
    }),
    { faces: faces([0, face("happy", "open")], [900, happy]), pose: 600, confetti: true },
  ),
  // First miss: a gentle purr, eyes smiling, a slow tilt.
  encourage: clip(
    2000,
    merge(nods(300, 1700, 1, 4, 6), { tail: { r: [k(0, 0), k(600, 12, "inOut"), k(1500, 12), k(2000, 0, "inOut")] } }),
    { faces: faces([0, face("happy", "smile")], [1600, rest]), pose: 900 },
  ),
  // Second miss: a helpful paw points to the clue, tapping twice.
  hint: clip(
    3000,
    {
      armR: { r: [k(0, 0), k(450, -75, "back"), k(900, -65, "inOut"), k(1150, -75, "inOut"), k(1500, -65, "inOut"), k(1750, -75, "inOut"), k(2600, -75), k(3000, 0, "inOut")] },
      pupils: { x: [k(0, 0), k(400, 4), k(2600, 4), k(3000, 0)], y: [k(0, 0), k(400, 2), k(2600, 2), k(3000, 0)] },
      head: { r: [k(0, 0), k(500, 6, "inOut"), k(2600, 6), k(3000, 0, "inOut")] },
    },
    { faces: faces([0, face("open", "talk")], [700, face("open", "smile")]), pose: 1150 },
  ),
  // Third miss: tail curled close and one slow breath, eyes closed.
  support: clip(
    4000,
    {
      body: { sy: [k(0, 1), k(1800, 1.06, "inOut"), k(3600, 1, "inOut")] },
      head: { y: [k(0, 0), k(1800, -4, "inOut"), k(3600, 0, "inOut")], r: [k(0, 0), k(1000, 5, "inOut"), k(3200, 5), k(4000, 0, "inOut")] },
      tail: { r: [k(0, 0), k(1200, 24, "inOut"), k(3200, 24), k(4000, 0, "inOut")] },
    },
    { faces: faces([0, face("closed", "soft")], [3200, rest]), pose: 1800 },
  ),
  // 30 s without a touch: the playful prowl from the spec. She crouches low and stalks two slow
  // steps one way and back, eyes peering over her glasses and tail low and twitching, then pops up
  // with ears perked and a paw wave.
  attention: clip(
    2000,
    {
      root: {
        x: [k(0, 0), k(350, -12, "inOut"), k(700, -12), k(1050, 10, "inOut"), k(1250, 10), k(1500, 0, "inOut")],
        y: [k(0, 0), k(200, 7, "out"), k(350, 5, "inOut"), k(525, 7, "inOut"), k(700, 5, "inOut"), k(875, 7, "inOut"), k(1050, 5, "inOut"), k(1250, 7), k(1450, -6, "out"), k(1650, 0, "bounce")],
        sy: [k(0, 1), k(200, 0.94, "out"), k(1250, 0.94), k(1450, 1.05, "out"), k(1700, 1, "inOut")],
      },
      head: { y: [k(0, 0), k(200, 5, "inOut"), k(1250, 5), k(1450, 0, "out")], r: [k(0, 0), k(350, -5, "inOut"), k(700, -5), k(1050, 5, "inOut"), k(1250, 5), k(1450, 0, "inOut")] },
      pupils: { y: [k(0, 0), k(200, -3, "inOut"), k(1250, -3), k(1400, 0)], x: [k(0, 0), k(350, -3, "inOut"), k(700, -3), k(1050, 3, "inOut"), k(1250, 3), k(1400, 0)] },
      tail: { r: [k(0, 0), k(250, 18, "inOut"), ...swing(250, 1250, 4, 6, 18).slice(1), k(1500, 0, "inOut"), ...swing(1500, 1950, 1, 14).slice(1)] },
      earL: { sy: [k(0, 1), k(1300, 1), k(1450, 1.25, "back"), k(1800, 1.25), k(2000, 1, "inOut")] },
      earR: { sy: [k(0, 1), k(1300, 1), k(1450, 1.25, "back"), k(1800, 1.25), k(2000, 1, "inOut")] },
      armR: { r: [k(0, 0), k(1300, 0), k(1500, -130, "back"), ...swing(1500, 1850, 1, 14, -130).slice(1), k(2000, 0, "inOut")] },
    },
    { faces: faces([0, face("look", "smile")], [1300, face("wide", "o")], [1500, face("open", "grin")]), pose: 1550 },
  ),
};

const sage: Rig = { id: "sage", viewBox: "0 0 200 200", Art, clips, gesture, face: rest, base: { bookOpen: { o: 0, sx: 0.5 } } };

export default sage;
