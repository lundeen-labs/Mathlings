/**
 * Pixel the Chameleon: the adaptive puzzle master who changes colour (spec: "Color-changing,
 * shape-shifting ... teaches flexible thinking strategies"). He swivels his turret eye and curls
 * his tail when idle, flashes a new colour when something works, tilts his head to think, and
 * flicks his tongue to point. His body colour can be set at runtime with `tint`.
 */

import { PALETTE } from "../../palette";
import type { Clip, Face } from "../clip";
import { Cheek, Eye, INK, line, Part, Shadow, Shine, thin } from "../kit";
import { breath, clip, face, faces, hops, k, merge, nods, swing } from "../moves";
import type { ArtProps, Rig } from "../types";

const BODY_PATH = "M 62,150 C 60,120 96,104 128,114 C 148,120 154,146 140,158 C 116,172 76,170 62,150 Z";
const HEAD_PATH = "M 122,100 C 128,82 162,80 172,102 C 178,116 170,134 150,136 C 134,138 118,126 122,100 Z";

function limb(d: string, width: number, fill: string) {
  return (
    <>
      <path d={d} fill="none" stroke={INK} strokeWidth={width + 9} strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={fill} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
    </>
  );
}

function Flash({ id, colour, d }: { id: string; colour: string; d: string }) {
  return (
    <Part id={id} at={[100, 140]}>
      <path d={d} fill={colour} />
    </Part>
  );
}

function Jaw({ f }: { f: Face }) {
  if (f.mouth === "grin" || f.mouth === "open" || f.mouth === "talk") {
    return (
      <g>
        <path d="M 147,121 Q 160,134 172,113 Q 160,123 147,121 Z" fill={INK} {...thin} />
        <ellipse cx={162} cy={125} rx={4} ry={2.2} fill={PALETTE.coral} />
      </g>
    );
  }
  if (f.mouth === "o") return <ellipse cx={165} cy={121} rx={3.5} ry={4.2} fill={INK} {...thin} />;
  if (f.mouth === "flat") return <path d="M 150,124 Q 161,123 170,118" fill="none" {...line} />;
  return <path d="M 148,122 Q 161,128 171,115" fill="none" {...line} />;
}

function Art({ face: f, uid, tint }: ArtProps) {
  const skin = tint ?? PALETTE.aqua;
  return (
    <g>
      <Shadow rx={56} y={190} />
      {/* the branch he grips */}
      <path d="M 14,178 Q 100,170 188,174" fill="none" stroke={INK} strokeWidth={17} strokeLinecap="round" />
      <path d="M 14,178 Q 100,170 188,174" fill="none" stroke={PALETTE.bark} strokeWidth={9} strokeLinecap="round" />
      <path d="M 176,172 Q 186,154 198,156 Q 194,170 176,172 Z" fill={PALETTE.canopy} {...thin} />
      <Part id="root" at={[100, 176]}>
        <Part id="tail" at={[66, 148]}>
          {limb("M 66,146 C 38,144 22,160 32,172 C 40,181 54,174 50,164 C 47,157 39,160 41,166", 9, skin)}
        </Part>
        <Part id="legL" at={[80, 160]}>
          {limb("M 80,158 L 72,174", 9, skin)}
        </Part>
        <Part id="body" at={[100, 170]}>
          <path d={BODY_PATH} fill={skin} />
          <Flash id="flash" colour={PALETTE.lemon} d={BODY_PATH} />
          <Flash id="flash2" colour={PALETTE.purple} d={BODY_PATH} />
          <g fill="none" stroke={PALETTE.turquoise} strokeWidth={6} strokeLinecap="round" opacity={0.75}>
            <path d="M 84,120 Q 80,140 88,162" />
            <path d="M 104,112 Q 100,138 106,166" />
            <path d="M 124,116 Q 122,140 126,160" />
          </g>
          <Shine cx={92} cy={124} rx={14} ry={6} rotate={-15} />
          <path d={BODY_PATH} fill="none" {...line} />
        </Part>
        <Part id="armR" at={[130, 156]}>
          {limb("M 130,156 L 136,172", 9, skin)}
        </Part>
        <Part id="head" at={[134, 124]}>
          <Part id="crest" at={[130, 100]}>
            <path d="M 121,106 C 118,82 134,64 156,80 C 148,88 132,94 121,106 Z" fill={PALETTE.turquoise} {...line} />
          </Part>
          <path d={HEAD_PATH} fill={skin} />
          <Flash id="flash" colour={PALETTE.lemon} d={HEAD_PATH} />
          <Flash id="flash2" colour={PALETTE.purple} d={HEAD_PATH} />
          <path d={HEAD_PATH} fill="none" {...line} />
          <Cheek cx={140} cy={124} r={6} />
          <circle cx={171} cy={107} r={1.8} fill={INK} />
          <Jaw f={f} />
          <Part id="tongue" at={[171, 117]}>
            <path d="M 171,117 Q 186,120 196,128" fill="none" stroke={INK} strokeWidth={10} strokeLinecap="round" />
            <path d="M 171,117 Q 186,120 196,128" fill="none" stroke={PALETTE.coral} strokeWidth={5} strokeLinecap="round" />
            <circle cx={197} cy={129} r={5.5} fill={PALETTE.coral} {...thin} />
          </Part>
          {/* the turret eye */}
          <circle cx={150} cy={103} r={16} fill={skin} {...line} />
          <Eye cx={151} cy={103} r={10.5} face={f} uid={uid} name="r" lid={skin} gaze={[2, 0]} />
        </Part>
      </Part>
    </g>
  );
}

const rest: Face = face("open", "smile");
const happy: Face = face("happy", "grin");

/** A colour flash: the body floods with `id`'s colour and fades back. */
const flash = (id: "flash" | "flash2", t0: number, peak: number, t1: number, amount = 0.85) => ({
  [id]: { o: [k(0, 0), k(t0, 0), k(peak, amount, "out"), k(t1, 0, "inOut")] },
});

const idle: Clip = clip(
  2000,
  merge(breath(0.035, 1.5), {
    tail: { r: [k(0, 0), k(1000, 3, "inOut"), k(2000, 0, "inOut")] },
    crest: { r: [k(0, 0), k(1000, -2, "inOut"), k(2000, 0, "inOut")] },
  }),
  { loop: true },
);

/** Idle gesture: the eye swivels around and the tail uncurls and curls again. */
const gesture: Clip = clip(2200, {
  pupils: { x: [k(0, 0), k(300, -4, "inOut"), k(800, -4), k(1100, 3, "inOut"), k(1700, 3), k(2200, 0, "inOut")], y: [k(0, 0), k(300, -3, "inOut"), k(800, -3), k(1100, 2, "inOut"), k(2200, 0, "inOut")] },
  tail: { r: [k(0, 0), k(600, -14, "inOut"), k(1500, -14), k(2200, 0, "inOut")] },
  head: { r: [k(0, 0), k(1100, -4, "inOut"), k(2200, 0, "inOut")] },
});

const clips: Rig["clips"] = {
  idle,
  // A colour flash, a head tilt and a front-foot wave.
  welcome: clip(
    2000,
    merge(flash("flash", 100, 400, 1300), {
      head: { r: [k(0, 0), k(400, -10, "back"), k(1600, -10), k(2000, 0, "inOut")] },
      armR: { r: [k(0, 0), k(400, -110, "back"), ...swing(400, 1600, 3, 14, -110).slice(1), k(2000, 0, "inOut")] },
    }),
    { faces: faces([0, face("wide", "o")], [350, happy], [1800, rest]), pose: 600 },
  ),
  // Tilts his head at the puzzle, looks closely, and points with his tongue and tail.
  demonstrate: clip(
    3000,
    {
      head: { r: [k(0, 0), k(500, 12, "inOut"), k(1400, 12), k(1800, -6, "inOut"), k(2600, -6), k(3000, 0, "inOut")] },
      pupils: { x: [k(0, 0), k(400, 3), k(1400, 3), k(1800, -2), k(2600, -2), k(3000, 0)], y: [k(0, 0), k(400, 4), k(1400, 4), k(3000, 0)] },
      tongue: { o: [k(0, 0), k(900, 0), k(910, 1), k(1500, 1), k(1510, 0)], sx: [k(0, 0.1), k(900, 0.1), k(1050, 1, "out"), k(1350, 1), k(1500, 0.1, "in")] },
      tail: { r: [k(0, 0), k(1800, 0), k(2200, -18, "inOut"), k(2700, -18), k(3000, 0, "inOut")] },
    },
    { faces: faces([0, face("open", "flat")], [900, face("open", "open")], [1500, rest]), pose: 1100 },
  ),
  // Level 1: one lemon colour flash.
  celebrate1: clip(1500, merge(flash("flash", 0, 300, 1300), nods(200, 900, 1, 3)), { faces: faces([0, happy]), pose: 300 }),
  // Level 2: lemon then purple flashes, a head tilt and a hop.
  celebrate2: clip(
    2500,
    merge(flash("flash", 0, 300, 1100), flash("flash2", 900, 1300, 2300), hops([[300, 400, 14]]), {
      head: { r: [k(0, 0), k(300, -12, "back"), k(1300, 10, "inOut"), k(2100, 0, "inOut")] },
    }),
    { faces: faces([0, happy]), pose: 400 },
  ),
  // Level 3: a rainbow of colour flashes, hops, a tail whirl and confetti.
  celebrate3: clip(
    3500,
    merge(
      flash("flash2", 700, 1000, 1600),
      {
        flash: { o: [k(0, 0), k(300, 0.85, "out"), k(900, 0, "inOut"), k(1400, 0), k(1700, 0.85, "out"), k(2300, 0, "inOut")] },
      },
      hops([[200, 460, 22], [1100, 460, 22]]),
      { tail: { r: swing(0, 3300, 4, 16) }, armR: { r: [k(0, 0), k(300, -120, "back"), k(3000, -120), k(3400, 0, "inOut")] } },
    ),
    { faces: faces([0, happy]), pose: 1700, confetti: true },
  ),
  // First miss: a friendly tilt and a soft colour pulse.
  encourage: clip(
    2000,
    merge(flash("flash2", 200, 600, 1500, 0.45), {
      head: { r: [k(0, 0), k(450, 10, "inOut"), k(1500, 10), k(2000, 0, "inOut")] },
    }),
    { faces: faces([0, face("open", "smile")]), pose: 600 },
  ),
  // Second miss: two tongue flicks at the answer, eye on it.
  hint: clip(
    3000,
    {
      tongue: {
        o: [k(0, 0), k(600, 0), k(610, 1), k(1100, 1), k(1110, 0), k(1600, 0), k(1610, 1), k(2100, 1), k(2110, 0)],
        sx: [k(0, 0.1), k(600, 0.1), k(750, 1, "out"), k(950, 1), k(1100, 0.1, "in"), k(1600, 0.1), k(1750, 1, "out"), k(1950, 1), k(2100, 0.1, "in")],
      },
      head: { r: [k(0, 0), k(400, 8, "inOut"), k(2500, 8), k(3000, 0, "inOut")] },
      pupils: { x: [k(0, 0), k(400, 3), k(2500, 3), k(3000, 0)], y: [k(0, 0), k(400, 3), k(2500, 3), k(3000, 0)] },
    },
    { faces: faces([0, face("open", "smile")], [600, face("open", "open")], [2200, rest]), pose: 800 },
  ),
  // Third miss: a slow breath, colours calm, tail curls snug.
  support: clip(
    4000,
    {
      body: { sy: [k(0, 1), k(1800, 1.07, "inOut"), k(3600, 1, "inOut")] },
      tail: { r: [k(0, 0), k(1200, 10, "inOut"), k(3200, 10), k(4000, 0, "inOut")] },
      head: { r: [k(0, 0), k(1800, 5, "inOut"), k(3600, 0, "inOut")] },
    },
    { faces: faces([0, face("closed", "soft")], [3200, rest]), pose: 1800 },
  ),
  // 30 s without a touch: two colour pulses, a tail wave and a hop.
  attention: clip(
    2000,
    merge(flash("flash", 0, 250, 650), flash("flash2", 650, 900, 1400), hops([[1200, 340, 12]]), {
      tail: { r: swing(0, 1900, 3, 16) },
    }),
    { faces: faces([0, face("wide", "o")], [900, happy]), pose: 250 },
  ),
};

const pixel: Rig = {
  id: "pixel",
  viewBox: "0 0 200 200",
  Art,
  clips,
  gesture,
  face: rest,
  base: { flash: { o: 0 }, flash2: { o: 0 }, tongue: { o: 0, sx: 0.1 } },
};

export default pixel;
