/**
 * Palette the Toucan: the colourful artist with a paint-splattered beak (spec: "Fluid, graceful
 * motions, paint flourishes ... Wings spread to show color spectrums"). She carries a paint palette
 * on her wing, tilts and taps her beak when idle, traces shapes in the air with her beak, flourishes
 * her wing, and splatters paint for a first-try answer.
 */

import { PALETTE } from "../../palette";
import type { Clip, Face } from "../clip";
import { Eye, INK, line, Part, Shadow, Shine, thin, WHITE } from "../kit";
import { breath, clip, face, faces, hops, k, merge, swing } from "../moves";
import type { ArtProps, Rig } from "../types";

const BODY = PALETTE.teal;
const WING = PALETTE.turquoise;

function Beak({ f }: { f: Face }) {
  const open = f.mouth === "grin" || f.mouth === "open" || f.mouth === "talk" || f.mouth === "o";
  const angle = f.mouth === "talk" || f.mouth === "o" ? 9 : 16;
  return (
    <g>
      <Part id="jaw" at={[118, 82]}>
        <g transform={open ? `rotate(${angle} 118 82)` : undefined}>
          <path d="M 117,81 C 142,83 168,83 187,83 C 172,98 140,99 119,92 Z" fill={PALETTE.golden} {...line} />
        </g>
      </Part>
      {open && <path d="M 122,84 C 140,90 160,90 176,86" fill="none" stroke={PALETTE.coral} strokeWidth={5} strokeLinecap="round" />}
      <path d="M 115,57 C 146,46 177,58 191,82 C 172,85 142,85 117,83 Z" fill={PALETTE.orange} {...line} />
      <path d="M 122,57 C 146,50 168,57 182,71" fill="none" stroke={PALETTE.golden} strokeWidth={5} strokeLinecap="round" />
      <path d="M 177,66 C 184,71 188,77 191,82 C 184,83 179,84 174,84 Z" fill={PALETTE.lightRed} />
      <path d="M 115,57 C 146,46 177,58 191,82 C 172,85 142,85 117,83 Z" fill="none" {...line} />
      {/* paint splatters on the beak */}
      <circle cx={140} cy={67} r={3.8} fill={PALETTE.purple} />
      <circle cx={147} cy={73} r={1.8} fill={PALETTE.purple} />
      <circle cx={158} cy={64} r={3} fill={PALETTE.sky} />
      <circle cx={129} cy={74} r={2.6} fill={WHITE} />
      <circle cx={166} cy={74} r={2.2} fill={PALETTE.lavender} />
    </g>
  );
}

function Splats() {
  const drops: [number, number, number, string][] = [
    [40, 70, 7, PALETTE.purple],
    [160, 118, 6, PALETTE.coral],
    [52, 132, 5, PALETTE.sky],
    [150, 36, 6, PALETTE.lemon],
    [30, 104, 4, PALETTE.orange],
    [174, 92, 4.5, PALETTE.lavender],
  ];
  return (
    <Part id="splats" at={[100, 100]}>
      {drops.map(([x, y, r, c]) => (
        <g key={`${x}-${y}`}>
          <circle cx={x} cy={y} r={r} fill={c} {...thin} />
          <circle cx={x + r * 1.3} cy={y - r * 0.8} r={r * 0.35} fill={c} />
          <circle cx={x - r * 1.1} cy={y + r * 0.9} r={r * 0.3} fill={c} />
        </g>
      ))}
    </Part>
  );
}

function Art({ face: f, uid }: ArtProps) {
  return (
    <g>
      <Shadow rx={44} y={192} />
      <path d="M 16,170 Q 100,162 186,168" fill="none" stroke={INK} strokeWidth={16} strokeLinecap="round" />
      <path d="M 16,170 Q 100,162 186,168" fill="none" stroke={PALETTE.bark} strokeWidth={8} strokeLinecap="round" />
      <path d="M 24,168 Q 12,150 2,154 Q 6,168 24,168 Z" fill={PALETTE.canopy} {...thin} />
      <Splats />
      <Part id="root" at={[96, 168]}>
        <Part id="tail" at={[92, 158]}>
          <path d="M 82,150 L 78,192 Q 90,198 100,192 L 104,150 Z" fill={BODY} {...line} />
          <path d="M 91,160 L 90,188" fill="none" {...thin} opacity={0.4} />
        </Part>
        <Part id="wingL" at={[70, 104]}>
          <path d="M 70,98 C 46,110 46,152 66,164 C 74,142 80,120 70,98 Z" fill={WING} {...line} />
        </Part>
        <Part id="body" at={[96, 166]}>
          <ellipse cx={96} cy={126} rx={34} ry={42} fill={BODY} {...line} />
          <path d="M 98,92 C 124,92 132,116 124,140 C 118,152 104,150 100,140 C 92,124 90,104 98,92 Z" fill={PALETTE.lemon} />
          <Shine cx={80} cy={112} rx={10} ry={16} rotate={10} />
        </Part>
        {/* feet on the branch */}
        {[86, 106].map((x) => (
          <path key={x} d={`M ${x - 6},${166} q 2,-6 6,-6 q 4,0 6,6`} fill="none" stroke={PALETTE.golden} strokeWidth={5} strokeLinecap="round" />
        ))}
        <Part id="wingR" at={[114, 106]}>
          <path d="M 114,102 C 142,106 148,146 124,168 C 116,150 106,128 114,102 Z" fill={WING} {...line} />
          <path d="M 122,118 Q 130,134 126,152" fill="none" {...thin} opacity={0.4} />
          {/* her paint palette */}
          <g transform="rotate(-18 132 150)">
            <path d="M 118,146 C 118,136 146,134 148,146 C 150,154 140,152 138,158 C 136,164 118,158 118,146 Z" fill={PALETTE.peach} {...thin} />
            <circle cx={126} cy={145} r={3} fill={PALETTE.purple} />
            <circle cx={134} cy={142} r={3} fill={PALETTE.coral} />
            <circle cx={142} cy={146} r={3} fill={PALETTE.sky} />
            <circle cx={126} cy={153} r={2.6} fill={PALETTE.golden} />
          </g>
        </Part>
        <Part id="head" at={[96, 98]}>
          <circle cx={94} cy={68} r={32} fill={BODY} {...line} />
          <Shine cx={80} cy={50} rx={10} ry={6} />
          <ellipse cx={107} cy={64} rx={14} ry={13} fill={PALETTE.sky} />
          <ellipse cx={80} cy={63} rx={11} ry={11} fill={PALETTE.sky} />
          <Eye cx={80} cy={63} r={8.5} face={f} uid={uid} name="l" lid={PALETTE.sky} gaze={[1.5, 0]} />
          <Eye cx={107} cy={64} r={9.5} face={f} uid={uid} name="r" lid={PALETTE.sky} gaze={[1.5, 0]} />
          <Beak f={f} />
        </Part>
      </Part>
    </g>
  );
}

const rest = face("open", "smile");
const happy = face("happy", "grin");

/** The wing flourish: the near wing sweeps out and up in a graceful arc and settles. */
const flourish = (t0: number, t1: number) => ({
  wingR: { r: [k(0, 0), k(t0, 0), k(t0 + (t1 - t0) * 0.35, -95, "back"), k(t0 + (t1 - t0) * 0.6, -70, "inOut"), k(t1, 0, "inOut")] },
});

const idle: Clip = clip(
  2000,
  merge(breath(0.03, 2), {
    tail: { r: [k(0, 0), k(1000, 3, "inOut"), k(2000, 0, "inOut")] },
    wingR: { r: [k(0, 0), k(1000, -2, "inOut"), k(2000, 0, "inOut")] },
  }),
  { loop: true },
);

/** Idle gesture: a curious head tilt and two beak taps. */
const gesture: Clip = clip(2000, {
  head: { r: [k(0, 0), k(350, -9, "inOut"), k(700, 4, "inOut"), k(900, -2, "inOut"), k(1150, 4, "inOut"), k(1500, 0, "inOut")] },
  wingR: { r: [k(0, 0), k(1300, 0), k(1600, 8, "inOut"), k(2000, 0, "inOut")] },
});

const clips: Rig["clips"] = {
  idle,
  // A wing flourish and an artist's bow.
  welcome: clip(
    2000,
    merge(flourish(0, 1300), {
      head: { r: [k(0, 0), k(1100, 0), k(1400, 14, "inOut"), k(1700, 14), k(2000, 0, "inOut")] },
      body: { r: [k(0, 0), k(1100, 0), k(1400, 5, "inOut"), k(1700, 5), k(2000, 0, "inOut")] },
    }),
    { faces: faces([0, face("open", "talk")], [400, happy], [1400, face("happy", "smile")]), pose: 500 },
  ),
  // Traces a shape in the air with her beak, twice round, eyes following.
  demonstrate: clip(
    3000,
    {
      head: {
        x: [k(0, 0), k(300, 6, "inOut"), k(700, 0, "inOut"), k(1100, -6, "inOut"), k(1500, 0, "inOut"), k(1900, 6, "inOut"), k(2300, 0, "inOut"), k(2700, -6, "inOut"), k(3000, 0, "inOut")],
        y: [k(0, 0), k(300, -2, "inOut"), k(700, -7, "inOut"), k(1100, -2, "inOut"), k(1500, 3, "inOut"), k(1900, -2, "inOut"), k(2300, -7, "inOut"), k(2700, -2, "inOut"), k(3000, 0, "inOut")],
        r: [k(0, 0), k(700, -6, "inOut"), k(1500, 6, "inOut"), k(2300, -6, "inOut"), k(3000, 0, "inOut")],
      },
      wingR: { r: [k(0, 0), k(500, -30, "inOut"), k(2500, -30), k(3000, 0, "inOut")] },
    },
    { faces: faces([0, face("open", "smile")], [600, face("look", "smile")], [2700, rest]), pose: 1100 },
  ),
  // Level 1: a quick wing flourish.
  celebrate1: clip(1500, flourish(0, 1400), { faces: faces([0, happy]), pose: 500 }),
  // Level 2: the paint splatter celebration from the spec, with a flourish and a hop.
  celebrate2: clip(
    2500,
    merge(flourish(0, 1600), hops([[200, 420, 14]]), {
      splats: { o: [k(0, 0), k(350, 0), k(450, 1, "out"), k(2000, 1), k(2450, 0, "inOut")], sx: [k(0, 0.4), k(350, 0.4), k(600, 1, "back")], sy: [k(0, 0.4), k(350, 0.4), k(600, 1, "back")] },
    }),
    { faces: faces([0, happy]), pose: 1000 },
  ),
  // Level 3: both wings spread and flap, paint splatters, hops, confetti.
  celebrate3: clip(
    3500,
    merge(hops([[200, 460, 22], [1000, 460, 22]]), {
      wingR: { r: [k(0, 0), k(300, -95, "back"), ...swing(300, 3000, 5, 18, -95).slice(1), k(3400, 0, "inOut")] },
      wingL: { r: [k(0, 0), k(300, 95, "back"), ...swing(300, 3000, 5, -18, 95).slice(1), k(3400, 0, "inOut")] },
      splats: { o: [k(0, 0), k(500, 0), k(600, 1, "out"), k(3000, 1), k(3450, 0, "inOut")], sx: [k(0, 0.4), k(500, 0.4), k(750, 1, "back")], sy: [k(0, 0.4), k(500, 0.4), k(750, 1, "back")] },
    }),
    { faces: faces([0, happy]), pose: 1500, confetti: true },
  ),
  // First miss: a gentle bow and an open wing, "try another stroke".
  encourage: clip(
    2000,
    {
      head: { r: [k(0, 0), k(500, 12, "inOut"), k(1300, 12), k(1800, 0, "inOut")] },
      wingR: { r: [k(0, 0), k(500, -45, "inOut"), k(1500, -45), k(2000, 0, "inOut")] },
    },
    { faces: faces([0, face("open", "smile")], [500, face("happy", "smile")], [1600, rest]), pose: 800 },
  ),
  // Second miss: step-by-step beak guidance, three taps towards the answer.
  hint: clip(
    3000,
    {
      head: {
        r: [k(0, 0), k(400, 10, "inOut"), k(700, 18, "out"), k(900, 10, "inOut"), k(1300, 18, "out"), k(1500, 10, "inOut"), k(1900, 18, "out"), k(2100, 10, "inOut"), k(2600, 10), k(3000, 0, "inOut")],
      },
      pupils: { x: [k(0, 0), k(400, 2), k(2600, 2), k(3000, 0)], y: [k(0, 0), k(400, 3), k(2600, 3), k(3000, 0)] },
    },
    { faces: faces([0, face("open", "talk")], [600, face("open", "smile")], [2500, rest]), pose: 700 },
  ),
  // Third miss: wings folded close and a slow, swaying breath.
  support: clip(
    4000,
    {
      wingR: { r: [k(0, 0), k(900, 8, "inOut"), k(3200, 8), k(4000, 0, "inOut")] },
      wingL: { r: [k(0, 0), k(900, -8, "inOut"), k(3200, -8), k(4000, 0, "inOut")] },
      body: { sy: [k(0, 1), k(1800, 1.06, "inOut"), k(3600, 1, "inOut")] },
      root: { r: [k(0, 0), k(1000, 3, "inOut"), k(2000, -3, "inOut"), k(3000, 3, "inOut"), k(4000, 0, "inOut")] },
    },
    { faces: faces([0, face("closed", "soft")], [3200, rest]), pose: 1800 },
  ),
  // 30 s without a touch: wing flaps, a hop and a head bob.
  attention: clip(
    2000,
    merge(hops([[700, 340, 12]]), {
      wingR: { r: [k(0, 0), ...swing(0, 1800, 3, 30, -55), k(2000, 0, "inOut")] },
      wingL: { r: [k(0, 0), ...swing(0, 1800, 3, -30, 55), k(2000, 0, "inOut")] },
      head: { y: [k(0, 0), k(250, -5), k(500, 0), k(750, -5), k(1000, 0)] },
    }),
    { faces: faces([0, face("wide", "o")], [600, happy]), pose: 400 },
  ),
};

const palette: Rig = { id: "palette", viewBox: "0 0 200 200", Art, clips, gesture, face: rest, base: { splats: { o: 0 } } };

export default palette;
