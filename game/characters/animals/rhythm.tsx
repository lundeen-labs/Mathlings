/**
 * Rhythm the Frog: the cheerful pond musician (spec: "Hops between lily pad instruments, teaches
 * rhythm patterns"). Hopping, dancing and musical movements: he puffs his throat and taps a foot
 * when idle, hop-dances to a beat with music notes floating up, and flicks his tongue to point.
 */

import { PALETTE } from "../../palette";
import type { Clip } from "../clip";
import { Cheek, Eye, INK, line, Mouth, Part, Shadow, Shine, thin } from "../kit";
import { breath, clip, face, faces, hops, k, merge, nods, swing } from "../moves";
import type { ArtProps, Rig } from "../types";

const SKIN = PALETTE.mint;
const BELLY = PALETTE.lemon;
const SPOT = PALETTE.turquoise;

function limb(d: string, width: number) {
  return (
    <>
      <path d={d} fill="none" stroke={INK} strokeWidth={width + 9} strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={SKIN} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
    </>
  );
}

function Foot({ x, side }: { x: number; side: -1 | 1 }) {
  return (
    <path
      d={`M ${x - side * 6},${178} q ${side * 6},-8 ${side * 14},-4 q ${side * 8},0 ${side * 10},8 q ${-side * 4},6 ${-side * 10},4 q ${-side * 6},4 ${-side * 12},0 q ${-side * 6},0 ${-side * 2},-8 Z`}
      fill={SKIN}
      {...line}
    />
  );
}

function Arm({ side }: { side: -1 | 1 }) {
  const sx = 100 + side * 30;
  return (
    <Part id={side < 0 ? "armL" : "armR"} at={[sx, 140]}>
      {limb(`M ${sx},${140} Q ${sx + side * 10},${156} ${sx + side * 4},${170}`, 9)}
      {[-6, 0, 6].map((dx) => (
        <circle key={dx} cx={sx + side * 4 + dx} cy={173} r={4} fill={SKIN} {...thin} />
      ))}
    </Part>
  );
}

function Note() {
  return (
    <Part id="note" at={[152, 64]}>
      <path d="M 156,40 L 156,62" stroke={INK} strokeWidth={3.5} strokeLinecap="round" />
      <path d="M 156,40 Q 166,42 168,52" fill="none" stroke={INK} strokeWidth={3.5} strokeLinecap="round" />
      <ellipse cx={150} cy={63} rx={7} ry={5.5} fill={PALETTE.purple} {...thin} transform="rotate(-20 150 63)" />
    </Part>
  );
}

function Art({ face: f, uid }: ArtProps) {
  return (
    <g>
      <Shadow rx={52} />
      <Part id="root" at={[100, 186]}>
        <Part id="spin" at={[100, 124]}>
        {/* folded back legs */}
        <Part id="legL" at={[66, 170]}>
          <ellipse cx={64} cy={164} rx={24} ry={17} fill={SKIN} {...line} />
          <Foot x={58} side={-1} />
        </Part>
        <Part id="legR" at={[134, 170]}>
          <ellipse cx={136} cy={164} rx={24} ry={17} fill={SKIN} {...line} />
          <Foot x={142} side={1} />
        </Part>
        <Part id="body" at={[100, 182]}>
          <ellipse cx={100} cy={148} rx={38} ry={32} fill={SKIN} {...line} />
          <ellipse cx={100} cy={156} rx={25} ry={20} fill={BELLY} />
          <circle cx={70} cy={140} r={4} fill={SPOT} />
          <circle cx={131} cy={136} r={5} fill={SPOT} />
          <circle cx={126} cy={150} r={3} fill={SPOT} />
        </Part>
        <Arm side={-1} />
        <Arm side={1} />
        <Part id="head" at={[100, 128]}>
          {/* eye bumps */}
          <circle cx={73} cy={72} r={21} fill={SKIN} {...line} />
          <circle cx={127} cy={72} r={21} fill={SKIN} {...line} />
          <ellipse cx={100} cy={100} rx={54} ry={34} fill={SKIN} {...line} />
          <path d="M 56,90 Q 64,78 80,80 L 120,80 Q 136,78 144,90 Z" fill={SKIN} />
          <Shine cx={68} cy={88} rx={12} ry={6} />
          <circle cx={112} cy={86} r={3} fill={SPOT} />
          <circle cx={86} cy={84} r={2.5} fill={SPOT} />
          {/* The throat sac sits under a closed mouth; an open grin or song would show it as a ring. */}
          {(f.mouth === "smile" || f.mouth === "soft" || f.mouth === "flat" || f.mouth === "o") && (
            <Part id="throat" at={[100, 120]}>
              <ellipse cx={100} cy={124} rx={15} ry={7} fill={BELLY} {...thin} />
            </Part>
          )}
          <Cheek cx={62} cy={106} r={8} />
          <Cheek cx={138} cy={106} r={8} />
          <circle cx={93} cy={92} r={1.8} fill={INK} />
          <circle cx={107} cy={92} r={1.8} fill={INK} />
          <Mouth cx={100} cy={104} w={50} face={f} />
          <Part id="tongue" at={[100, 108]}>
            <path d="M 100,108 Q 130,112 156,124" fill="none" stroke={INK} strokeWidth={11} strokeLinecap="round" />
            <path d="M 100,108 Q 130,112 156,124" fill="none" stroke={PALETTE.coral} strokeWidth={5.5} strokeLinecap="round" />
          </Part>
          <Eye cx={73} cy={71} r={14} face={f} uid={uid} name="l" lid={SKIN} arcBack={SKIN} />
          <Eye cx={127} cy={71} r={14} face={f} uid={uid} name="r" lid={SKIN} arcBack={SKIN} />
        </Part>
        <Note />
        </Part>
      </Part>
    </g>
  );
}

const rest = face("open", "smile");
const happy = face("happy", "grin");

/** A floating music note: appears, rises and fades. */
const note = (t0: number, t1: number) => ({
  note: {
    o: [k(0, 0), k(t0, 0), k(t0 + 120, 1), k(t1 - 200, 1), k(t1, 0)],
    y: [k(0, 0), k(t0, 0), k(t1, -26, "out")],
    x: [k(0, 0), k(t0, 0), k(t1, 8, "inOut")],
    r: [k(0, 0), ...swing(t0, t1, 2, 10).slice(1)],
  },
});

/** The hop-dance: side to side on each beat with a small hop and alternating arms. */
const hopDance = (start: number, beats: number, beat: number, height: number) => {
  const list: [number, number, number][] = [];
  const x = [k(0, 0)];
  const armL = [k(0, 0)];
  const armR = [k(0, 0)];
  for (let i = 0; i < beats; i++) {
    const t = start + i * beat;
    list.push([t, beat - 140, height]);
    x.push(k(t + beat * 0.6, i % 2 === 0 ? 10 : -10, "inOut"));
    armL.push(k(t + beat * 0.5, i % 2 === 0 ? 120 : 20, "back"));
    armR.push(k(t + beat * 0.5, i % 2 === 0 ? -20 : -120, "back"));
  }
  const end = start + beats * beat;
  x.push(k(end + 200, 0, "inOut"));
  armL.push(k(end + 200, 0, "inOut"));
  armR.push(k(end + 200, 0, "inOut"));
  return merge(hops(list, 0.14), { root: { x }, armL: { r: armL }, armR: { r: armR } });
};

const idle: Clip = clip(
  2000,
  merge(breath(0.04, 2), {
    throat: { sx: [k(0, 1), k(1000, 1.12, "inOut"), k(2000, 1, "inOut")], sy: [k(0, 1), k(1000, 1.2, "inOut"), k(2000, 1, "inOut")] },
  }),
  { loop: true },
);

/** Idle gesture: a croak (throat puff), a foot tap and one note. */
const gesture: Clip = clip(
  1800,
  merge(note(300, 1700), {
    throat: { sx: [k(0, 1), k(250, 1.7, "out"), k(500, 1, "in"), k(750, 1.7, "out"), k(1000, 1, "in")], sy: [k(0, 1), k(250, 1.9, "out"), k(500, 1, "in"), k(750, 1.9, "out"), k(1000, 1, "in")] },
    legR: { r: [k(0, 0), k(300, -8, "out"), k(450, 0, "in"), k(750, -8, "out"), k(900, 0, "in"), k(1200, -8, "out"), k(1350, 0, "in")] },
  }),
);

const clips: Rig["clips"] = {
  idle,
  // A hop towards the child and a wave.
  welcome: clip(
    2000,
    merge(hops([[100, 420, 22]]), note(500, 1900), {
      armR: { r: [k(0, 0), k(500, -150, "back"), ...swing(500, 1600, 3, 15, -150).slice(1), k(2000, 0, "inOut")] },
    }),
    { faces: faces([0, face("wide", "grin")], [500, happy], [1800, rest]), pose: 900 },
  ),
  // The hop-dance to a beat that shows the rhythm of the activity.
  demonstrate: clip(3000, merge(hopDance(100, 5, 520, 12), note(300, 1500), { tongue: { o: [k(0, 0)] } }), {
    faces: faces([0, face("open", "grin")], [2800, rest]),
    pose: 700,
  }),
  // Level 1: a small happy hop.
  celebrate1: clip(1500, merge(hops([[100, 380, 16]])), { faces: faces([0, happy]), pose: 330 }),
  // Level 2: a two-hop dance with arms up and a note.
  celebrate2: clip(
    2500,
    merge(hopDance(100, 3, 620, 20), note(200, 1600)),
    { faces: faces([0, happy]), pose: 420 },
  ),
  // Level 3: three big hops, a spin on the last, notes and confetti.
  celebrate3: clip(
    3500,
    merge(hops([[100, 520, 30], [800, 520, 30], [1500, 700, 40]]), note(200, 1400), {
      spin: { r: [k(0, 0), k(1590, 0), k(2290, 360, "inOut"), k(3500, 360)] },
      armL: { r: [k(0, 0), k(250, 140, "back"), k(3000, 140), k(3400, 0, "inOut")] },
      armR: { r: [k(0, 0), k(250, -140, "back"), k(3000, -140), k(3400, 0, "inOut")] },
    }),
    { faces: faces([0, happy]), pose: 1060, confetti: true },
  ),
  // First miss: nods and foot taps to a gentle beat, keep going.
  encourage: clip(
    2000,
    merge(nods(200, 1800, 3, 4), {
      legR: { r: [k(0, 0), k(350, -9, "out"), k(500, 0, "in"), k(870, -9, "out"), k(1020, 0, "in"), k(1400, -9, "out"), k(1550, 0, "in")] },
      armL: { r: [k(0, 0), k(400, 30, "inOut"), k(1600, 30), k(2000, 0, "inOut")] },
    }),
    { faces: faces([0, face("open", "smile")]), pose: 500 },
  ),
  // Second miss: points with a hand and a quick tongue flick, twice.
  hint: clip(
    3000,
    {
      armR: { r: [k(0, 0), k(400, -75, "back"), k(2600, -75), k(3000, 0, "inOut")] },
      tongue: {
        o: [k(0, 0), k(700, 0), k(710, 1), k(1150, 1), k(1160, 0), k(1600, 0), k(1610, 1), k(2050, 1), k(2060, 0)],
        sx: [k(0, 0.1), k(700, 0.1), k(850, 1, "out"), k(1000, 1), k(1150, 0.1, "in"), k(1600, 0.1), k(1750, 1, "out"), k(1900, 1), k(2050, 0.1, "in")],
      },
      pupils: { x: [k(0, 0), k(400, 4), k(2600, 4), k(3000, 0)], y: [k(0, 0), k(400, 3), k(2600, 3), k(3000, 0)] },
    },
    { faces: faces([0, face("open", "smile")], [700, face("open", "open")], [2100, face("open", "smile")]), pose: 900 },
  ),
  // Third miss: a slow, swaying breath together.
  support: clip(
    4000,
    {
      body: { sy: [k(0, 1), k(1800, 1.08, "inOut"), k(3600, 1, "inOut")] },
      throat: { sx: [k(0, 1), k(1800, 1.4, "inOut"), k(3600, 1, "inOut")], sy: [k(0, 1), k(1800, 1.5, "inOut"), k(3600, 1, "inOut")] },
      root: { r: [k(0, 0), k(1000, 3, "inOut"), k(2000, -3, "inOut"), k(3000, 3, "inOut"), k(4000, 0, "inOut")] },
    },
    { faces: faces([0, face("closed", "soft")], [3200, rest]), pose: 1800 },
  ),
  // 30 s without a touch: a double hop and a big croak.
  attention: clip(
    2000,
    merge(hops([[100, 380, 20], [620, 380, 20]]), note(1000, 1950), {
      throat: { sx: [k(0, 1), k(1200, 1), k(1400, 1.9, "out"), k(1800, 1, "in")], sy: [k(0, 1), k(1200, 1), k(1400, 2.1, "out"), k(1800, 1, "in")] },
    }),
    { faces: faces([0, face("wide", "grin")], [1200, face("open", "o")], [1800, happy]), pose: 1450 },
  ),
};

const rhythm: Rig = {
  id: "rhythm",
  viewBox: "0 0 200 200",
  Art,
  clips,
  gesture,
  face: rest,
  base: { note: { o: 0 }, tongue: { o: 0, sx: 0.1 } },
};

export default rhythm;
