/**
 * Echo the Parrot: the social communicator (spec: "Repeats words clearly, practices pronunciation,
 * and encourages verbal expression ... Wing gestures, mimicking actions"). She bobs her head when
 * idle, talks with her beak and gestures with her wings while showing how, raises her crest when
 * excited and flies up for a mastered skill.
 */

import { PALETTE } from "../../palette";
import type { Clip, Face } from "../clip";
import { Cheek, Eye, INK, line, Part, Shadow, Shine, thin, WHITE } from "../kit";
import { breath, clip, face, faces, hops, k, merge, swing } from "../moves";
import type { ArtProps, Rig } from "../types";

const BODY = PALETTE.lightRed;

function Wing({ side }: { side: -1 | 1 }) {
  const x = (v: number) => 100 + side * v;
  return (
    <Part id={side < 0 ? "wingL" : "wingR"} at={[x(28), 102]}>
      <path d={`M ${x(28)},${98} C ${x(50)},${110} ${x(50)},${150} ${x(32)},${166} C ${x(22)},${142} ${x(18)},${118} ${x(28)},${98} Z`} fill={PALETTE.golden} {...line} />
      <path d={`M ${x(44)},${138} C ${x(44)},${152} ${x(40)},${160} ${x(32)},${166} C ${x(28)},${156} ${x(26)},${146} ${x(26)},${140} Z`} fill={PALETTE.sky} />
      <path d={`M ${x(28)},${98} C ${x(50)},${110} ${x(50)},${150} ${x(32)},${166} C ${x(22)},${142} ${x(18)},${118} ${x(28)},${98} Z`} fill="none" {...line} />
      <path d={`M ${x(34)},${118} Q ${x(40)},${128} ${x(38)},${140}`} fill="none" {...thin} opacity={0.4} />
    </Part>
  );
}

function Beak({ f }: { f: Face }) {
  const open = f.mouth === "grin" || f.mouth === "open" || f.mouth === "talk" || f.mouth === "o";
  const drop = f.mouth === "talk" || f.mouth === "o" ? 4 : 7;
  return (
    <g>
      <Part id="jaw" at={[100, 92]}>
        <g transform={open ? `translate(0 ${drop})` : undefined}>
          {open && <ellipse cx={100} cy={94} rx={8} ry={4} fill={PALETTE.coral} />}
          <path d="M 89,90 Q 100,99 111,90 Q 108,104 100,106 Q 92,104 89,90 Z" fill={INK} {...thin} />
        </g>
      </Part>
      <path d="M 85,80 Q 100,70 115,80 Q 114,96 101,106 Q 100,100 96,97 Q 87,92 85,80 Z" fill={PALETTE.lemon} {...line} />
      <path d="M 96,98 Q 100,100 101,106" fill="none" {...thin} />
    </g>
  );
}

function Art({ face: f, uid }: ArtProps) {
  return (
    <g>
      <Shadow rx={42} y={192} />
      <path d="M 14,164 Q 100,156 188,162" fill="none" stroke={INK} strokeWidth={16} strokeLinecap="round" />
      <path d="M 14,164 Q 100,156 188,162" fill="none" stroke={PALETTE.bark} strokeWidth={8} strokeLinecap="round" />
      <path d="M 180,160 Q 192,144 200,150 Q 196,162 180,160 Z" fill={PALETTE.canopy} {...thin} />
      <Part id="root" at={[100, 160]}>
        <Part id="tail" at={[100, 150]}>
          <path d="M 86,146 L 78,190 Q 84,195 90,191 L 98,150 Z" fill={PALETTE.golden} {...line} />
          <path d="M 114,146 L 122,190 Q 116,195 110,191 L 102,150 Z" fill={PALETTE.golden} {...line} />
          <path d="M 93,148 L 92,198 Q 100,204 108,198 L 107,148 Z" fill={PALETTE.sky} {...line} />
        </Part>
        <Part id="body" at={[100, 160]}>
          <ellipse cx={100} cy={122} rx={34} ry={38} fill={BODY} {...line} />
          <g fill="none" stroke={INK} strokeWidth={2} strokeLinecap="round" opacity={0.22}>
            <path d="M 88,120 q 6,6 12,0 q 6,6 12,0" />
            <path d="M 82,134 q 6,6 12,0 q 6,6 12,0 q 6,6 12,0" />
            <path d="M 88,148 q 6,6 12,0 q 6,6 12,0" />
          </g>
          <Shine cx={84} cy={108} rx={9} ry={14} rotate={15} />
        </Part>
        {[90, 110].map((x) => (
          <path key={x} d={`M ${x - 6},${160} q 2,-6 6,-6 q 4,0 6,6`} fill="none" stroke={PALETTE.purple} strokeWidth={5} strokeLinecap="round" />
        ))}
        <Wing side={-1} />
        <Wing side={1} />
        <Part id="head" at={[100, 98]}>
          <Part id="crest" at={[100, 40]}>
            <path d="M 92,42 Q 74,24 82,16 Q 94,26 98,40 Z" fill={BODY} {...line} />
            <path d="M 104,40 Q 106,12 120,16 Q 112,28 108,42 Z" fill={PALETTE.sky} {...line} />
            <path d="M 97,40 Q 88,10 100,6 Q 106,22 104,40 Z" fill={PALETTE.golden} {...line} />
          </Part>
          <circle cx={100} cy={68} r={34} fill={BODY} {...line} />
          <Shine cx={84} cy={48} rx={11} ry={6} />
          <ellipse cx={83} cy={66} rx={15} ry={14} fill={WHITE} />
          <ellipse cx={117} cy={66} rx={15} ry={14} fill={WHITE} />
          <g fill={INK} opacity={0.35}>
            <circle cx={72} cy={72} r={1.2} />
            <circle cx={76} cy={76} r={1.2} />
            <circle cx={128} cy={72} r={1.2} />
            <circle cx={124} cy={76} r={1.2} />
          </g>
          <Cheek cx={73} cy={84} r={6} />
          <Cheek cx={127} cy={84} r={6} />
          <Eye cx={84} cy={65} r={10} face={f} uid={uid} name="l" lid={WHITE} />
          <Eye cx={116} cy={65} r={10} face={f} uid={uid} name="r" lid={WHITE} />
          <Beak f={f} />
        </Part>
      </Part>
    </g>
  );
}

const rest = face("open", "smile");
const happy = face("happy", "grin");
const talk = face("open", "talk");

/** Beak chatter: alternate talking and resting faces every `step` ms. */
const chatter = (t0: number, t1: number, step: number, end: Face) => {
  const keys: [number, Face][] = [];
  let open = true;
  for (let t = t0; t < t1; t += step) {
    keys.push([t, open ? talk : rest]);
    open = !open;
  }
  keys.push([t1, end]);
  return keys;
};

const bob = (t0: number, count: number, beat: number, depth = 5) => ({
  head: { y: [k(0, 0), ...Array.from({ length: count }, (_, i) => [k(t0 + i * beat + beat / 2, depth, "out"), k(t0 + (i + 1) * beat, 0, "inOut")]).flat()] },
});

const crestUp = (t0: number, t1: number, t2: number) => ({
  crest: { sy: [k(0, 1), k(t0, 1.25, "back"), k(t1, 1.25), k(t2, 1, "inOut")], r: [k(0, 0), ...swing(t0, t1, 2, 6).slice(0)] },
});

const idle: Clip = clip(
  2000,
  merge(breath(0.035, 2), {
    crest: { r: [k(0, 0), k(1000, 3, "inOut"), k(2000, 0, "inOut")] },
    tail: { r: [k(0, 0), k(1000, -2, "inOut"), k(2000, 0, "inOut")] },
  }),
  { loop: true },
);

/** Idle gesture: the head bob from the spec, twice. */
const gesture: Clip = clip(1600, merge(bob(0, 2, 600), crestUp(200, 900, 1500)));

const clips: Rig["clips"] = {
  idle,
  // A wing wave, a head bob and "hello!" with the crest up.
  welcome: clip(
    2000,
    merge(bob(0, 2, 500), crestUp(150, 1400, 1900), {
      wingR: { r: [k(0, 0), k(350, -100, "back"), ...swing(350, 1600, 3, 18, -100).slice(1), k(2000, 0, "inOut")] },
    }),
    { faces: faces(...chatter(200, 1200, 200, happy)), pose: 800 },
  ),
  // Talks it through: beak chatter, a showing wing and alternating head tilts.
  demonstrate: clip(
    3000,
    {
      wingR: { r: [k(0, 0), k(400, -60, "inOut"), ...swing(400, 2600, 2, 12, -60).slice(1), k(3000, 0, "inOut")] },
      head: { r: [k(0, 0), k(500, -6, "inOut"), k(1200, 6, "inOut"), k(1900, -6, "inOut"), k(2600, 0, "inOut")] },
    },
    { faces: faces(...chatter(200, 2600, 220, rest)), pose: 900 },
  ),
  // Level 1: two happy head bobs and a crest pop.
  celebrate1: clip(1500, merge(bob(0, 2, 520, 6), crestUp(100, 900, 1400)), { faces: faces([0, happy]), pose: 300 }),
  // Level 2: both wings flap, crest up and a hop.
  celebrate2: clip(
    2500,
    merge(hops([[300, 420, 16]]), crestUp(100, 2000, 2400), {
      wingR: { r: [k(0, 0), ...swing(0, 2200, 4, 28, -60), k(2500, 0, "inOut")] },
      wingL: { r: [k(0, 0), ...swing(0, 2200, 4, -28, 60), k(2500, 0, "inOut")] },
    }),
    { faces: faces([0, happy]), pose: 500 },
  ),
  // Level 3: flaps hard, flies up and hovers, lands, confetti.
  celebrate3: clip(
    3500,
    merge(crestUp(100, 3000, 3400), {
      root: { y: [k(0, 0), k(200, 3, "out"), k(700, -34, "out"), k(1200, -30, "inOut"), k(1700, -36, "inOut"), k(2200, -30, "inOut"), k(2700, 0, "in"), k(2850, 3, "out"), k(3050, 0, "back")] },
      shadow: { sx: [k(0, 1), k(700, 0.6, "out"), k(2200, 0.6), k(2700, 1, "in")], sy: [k(0, 1), k(700, 0.6, "out"), k(2200, 0.6), k(2700, 1, "in")] },
      wingR: { r: [k(0, 0), ...swing(100, 2800, 9, 32, -70), k(3300, 0, "inOut")] },
      wingL: { r: [k(0, 0), ...swing(100, 2800, 9, -32, 70), k(3300, 0, "inOut")] },
      tail: { r: swing(0, 3300, 4, 8) },
    }),
    { faces: faces([0, happy]), pose: 1200, confetti: true },
  ),
  // First miss: a friendly tilt and a few kind words.
  encourage: clip(
    2000,
    {
      head: { r: [k(0, 0), k(400, 10, "inOut"), k(1600, 10), k(2000, 0, "inOut")] },
      wingR: { r: [k(0, 0), k(500, -40, "inOut"), k(1500, -40), k(2000, 0, "inOut")] },
    },
    { faces: faces(...chatter(300, 1300, 220, rest)), pose: 700 },
  ),
  // Second miss: a wing points the way while she says it again.
  hint: clip(
    3000,
    {
      wingR: { r: [k(0, 0), k(400, -85, "back"), k(800, -75, "inOut"), k(1200, -85, "inOut"), k(2600, -85), k(3000, 0, "inOut")] },
      pupils: { x: [k(0, 0), k(400, 3), k(2600, 3), k(3000, 0)], y: [k(0, 0), k(400, 2), k(2600, 2), k(3000, 0)] },
      head: { r: [k(0, 0), k(400, 7, "inOut"), k(2600, 7), k(3000, 0, "inOut")] },
    },
    { faces: faces(...chatter(400, 2200, 220, rest)), pose: 900 },
  ),
  // Third miss: wings wrapped close and a slow sway.
  support: clip(
    4000,
    {
      wingR: { r: [k(0, 0), k(900, 10, "inOut"), k(3200, 10), k(4000, 0, "inOut")] },
      wingL: { r: [k(0, 0), k(900, -10, "inOut"), k(3200, -10), k(4000, 0, "inOut")] },
      body: { sy: [k(0, 1), k(1800, 1.06, "inOut"), k(3600, 1, "inOut")] },
      root: { r: [k(0, 0), k(1000, 3, "inOut"), k(2000, -3, "inOut"), k(3000, 3, "inOut"), k(4000, 0, "inOut")] },
    },
    { faces: faces([0, face("closed", "soft")], [3200, rest]), pose: 1800 },
  ),
  // 30 s without a touch: crest up, a flap, a bob and a call.
  attention: clip(
    2000,
    merge(bob(800, 2, 450), crestUp(100, 1600, 1900), {
      wingR: { r: [k(0, 0), ...swing(0, 800, 2, 30, -60), k(1000, 0, "inOut")] },
      wingL: { r: [k(0, 0), ...swing(0, 800, 2, -30, 60), k(1000, 0, "inOut")] },
    }),
    { faces: faces([0, face("wide", "o")], [500, talk], [900, happy]), pose: 400 },
  ),
};

const echo: Rig = { id: "echo", viewBox: "0 0 200 200", Art, clips, gesture, face: rest };

export default echo;
