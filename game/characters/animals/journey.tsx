/**
 * Journey the Butterfly: the inspirational guide who celebrates growth (spec: "Floating,
 * transformative motions ... celebrates learning milestones as personal growth"). She floats
 * with a slow wing beat, loops the loop when idle, flies a figure of eight to show how, and swirls
 * through the biggest celebration when a skill is mastered.
 */

import { PALETTE } from "../../palette";
import type { Clip } from "../clip";
import { Cheek, Eye, INK, line, Mouth, Part, Shadow, Shine, thin, WHITE } from "../kit";
import { clip, face, faces, k, merge, swing } from "../moves";
import type { ArtProps, Rig } from "../types";

function Wing({ side }: { side: -1 | 1 }) {
  // Drawn for the left wing and mirrored about the body for the right.
  const mirror = side > 0 ? "translate(200 0) scale(-1 1)" : undefined;
  return (
    <Part id={side < 0 ? "wingL" : "wingR"} at={[100 + side * 2, 112]}>
      <g transform={mirror}>
        <path d="M 98,106 C 72,58 18,50 22,92 C 24,120 66,124 98,114 Z" fill={PALETTE.coral} {...line} />
        <circle cx={56} cy={88} r={14} fill={PALETTE.lemon} stroke={PALETTE.golden} strokeWidth={3} />
        <circle cx={56} cy={88} r={5} fill={PALETTE.purple} />
        <circle cx={34} cy={72} r={3} fill={WHITE} />
        <circle cx={28} cy={88} r={2.6} fill={WHITE} />
        <circle cx={44} cy={62} r={2.6} fill={WHITE} />
        <Shine cx={74} cy={84} rx={10} ry={5} rotate={-30} />
        <path d="M 98,116 C 70,120 38,140 50,166 C 62,184 94,158 98,124 Z" fill={PALETTE.purple} {...line} />
        <circle cx={66} cy={148} r={8} fill={PALETTE.sky} stroke={PALETTE.lavender} strokeWidth={2.5} />
        <circle cx={56} cy={164} r={2.4} fill={WHITE} />
      </g>
    </Part>
  );
}

function Antenna({ side }: { side: -1 | 1 }) {
  const x = (v: number) => 100 + side * v;
  return (
    <g>
      <path d={`M ${x(5)},${68} Q ${x(14)},${46} ${x(26)},${42}`} fill="none" stroke={INK} strokeWidth={3.5} strokeLinecap="round" />
      <circle cx={x(28)} cy={41} r={5} fill={PALETTE.coral} {...thin} />
    </g>
  );
}

function Art({ face: f, uid }: ArtProps) {
  return (
    <g>
      <Shadow rx={30} y={192} />
      <Part id="root" at={[100, 120]}>
        <Wing side={-1} />
        <Wing side={1} />
        <Part id="body" at={[100, 120]}>
          <ellipse cx={100} cy={128} rx={10} ry={31} fill={PALETTE.lavender} {...line} />
          <path d="M 91,118 Q 100,122 109,118 M 91,130 Q 100,134 109,130 M 92,142 Q 100,146 108,142" fill="none" stroke={PALETTE.purple} strokeWidth={3} strokeLinecap="round" />
        </Part>
        <Part id="head" at={[100, 100]}>
          <Part id="antennae" at={[100, 68]}>
            <Antenna side={-1} />
            <Antenna side={1} />
          </Part>
          <circle cx={100} cy={84} r={21} fill={PALETTE.lavender} {...line} />
          <Shine cx={92} cy={72} rx={6} ry={3.5} />
          <Cheek cx={86} cy={92} r={4.2} />
          <Cheek cx={114} cy={92} r={4.2} />
          <Mouth cx={100} cy={92} w={12} face={f} />
          <Eye cx={92} cy={82} r={6.8} face={f} uid={uid} name="l" lid={PALETTE.lavender} />
          <Eye cx={108} cy={82} r={6.8} face={f} uid={uid} name="r" lid={PALETTE.lavender} />
        </Part>
      </Part>
    </g>
  );
}

const rest = face("open", "smile");
const happy = face("happy", "grin");

/** Wing beats: both wings fold towards the body (scale x down) and open again `count` times. */
const flaps = (t0: number, t1: number, count: number, closed = 0.3) => {
  const keys = [k(0, 1), k(t0, 1)];
  const beat = (t1 - t0) / count;
  for (let i = 0; i < count; i++) keys.push(k(t0 + beat * (i + 0.5), closed, "inOut"), k(t0 + beat * (i + 1), 1, "inOut"));
  return { wingL: { sx: keys }, wingR: { sx: keys } };
};

/** A flight path for the whole butterfly, given as [ms, x, y] points. */
const path = (points: [number, number, number][]) => ({
  root: { x: points.map(([t, x]) => k(t, x, "inOut")), y: points.map(([t, , y]) => k(t, y, "inOut")) },
});

const idle: Clip = clip(
  2000,
  merge(flaps(0, 2000, 2, 0.7), {
    root: { y: [k(0, 0), k(1000, -6, "inOut"), k(2000, 0, "inOut")] },
    shadow: { sx: [k(0, 1), k(1000, 0.9, "inOut"), k(2000, 1, "inOut")] },
    antennae: { r: [k(0, 0), k(1000, 3, "inOut"), k(2000, 0, "inOut")] },
  }),
  { loop: true },
);

/** Idle gesture: a small loop the loop. */
const gesture: Clip = clip(
  2400,
  merge(flaps(0, 2400, 6, 0.4), path([[0, 0, 0], [600, 14, -10], [1200, 0, -22], [1800, -14, -10], [2400, 0, 0]]), {
    root: { r: [k(0, 0), k(600, 10, "inOut"), k(1800, -10, "inOut"), k(2400, 0, "inOut")] },
  }),
);

const clips: Rig["clips"] = {
  idle,
  // Flutters in from the side with an antenna wave.
  welcome: clip(
    2000,
    merge(flaps(0, 1800, 7, 0.3), path([[0, -40, -20], [900, 6, -6], [1400, 0, 0], [2000, 0, 0]]), {
      antennae: { r: swing(700, 1900, 3, 10) },
    }),
    { faces: faces([0, face("wide", "o")], [600, happy], [1800, rest]), pose: 1300 },
  ),
  // A figure-of-eight flight that shows the path to follow.
  demonstrate: clip(
    3000,
    merge(
      flaps(0, 3000, 10, 0.35),
      path([[0, 0, 0], [375, 16, -8], [750, 0, 0], [1125, -16, -8], [1500, 0, 0], [1875, 16, -8], [2250, 0, 0], [2625, -16, -8], [3000, 0, 0]]),
    ),
    { faces: faces([0, face("open", "smile")]), pose: 375 },
  ),
  // Level 1: a fast happy flutter, lifting a little.
  celebrate1: clip(1500, merge(flaps(0, 1400, 6, 0.25), path([[0, 0, 0], [500, 0, -12], [1500, 0, 0]])), { faces: faces([0, happy]), pose: 500 }),
  // Level 2: a flutter and a full spin in the air.
  celebrate2: clip(
    2500,
    merge(flaps(0, 2400, 9, 0.25), path([[0, 0, 0], [700, 0, -18], [1800, 0, -18], [2500, 0, 0]]), {
      root: { r: [k(0, 0), k(500, 0), k(1600, 360, "inOut"), k(2500, 360)] },
    }),
    { faces: faces([0, happy]), pose: 533 },
  ),
  // Level 3: the big swirl of growth, a spin and confetti.
  celebrate3: clip(
    3500,
    merge(
      flaps(0, 3400, 14, 0.25),
      path([[0, 0, 0], [500, 26, -14], [1000, 0, -30], [1500, -26, -14], [2000, 0, 0], [2500, 0, -16], [3500, 0, 0]]),
      { root: { r: [k(0, 0), k(2000, 0), k(2900, 360, "inOut"), k(3500, 360)], sx: [k(0, 1), k(1000, 1.12, "inOut"), k(2000, 1, "inOut")], sy: [k(0, 1), k(1000, 1.12, "inOut"), k(2000, 1, "inOut")] } },
    ),
    { faces: faces([0, happy]), pose: 1000, confetti: true },
  ),
  // First miss: floats a little closer with a gentle wing beat.
  encourage: clip(
    2000,
    merge(flaps(0, 2000, 3, 0.6), {
      root: { sx: [k(0, 1), k(600, 1.08, "inOut"), k(1500, 1.08), k(2000, 1, "inOut")], sy: [k(0, 1), k(600, 1.08, "inOut"), k(1500, 1.08), k(2000, 1, "inOut")] },
      antennae: { r: [k(0, 0), k(600, -6, "inOut"), k(1500, -6), k(2000, 0, "inOut")] },
    }),
    { faces: faces([0, face("open", "smile")]), pose: 900 },
  ),
  // Second miss: flutters towards the clue and points with her antennae.
  hint: clip(
    3000,
    merge(flaps(0, 3000, 8, 0.4), path([[0, 0, 0], [700, 16, 4], [2400, 16, 4], [3000, 0, 0]]), {
      root: { r: [k(0, 0), k(700, 12, "inOut"), k(2400, 12), k(3000, 0, "inOut")] },
      antennae: { r: [k(0, 0), k(700, 14, "inOut"), k(1100, 6, "inOut"), k(1500, 14, "inOut"), k(2400, 14), k(3000, 0, "inOut")] },
      pupils: { x: [k(0, 0), k(600, 2), k(2400, 2), k(3000, 0)], y: [k(0, 0), k(600, 1.5), k(2400, 1.5), k(3000, 0)] },
    }),
    { faces: faces([0, face("open", "smile")]), pose: 1500 },
  ),
  // Third miss: a slow wing breath, folding in for 2 s and opening for 2 s.
  support: clip(
    4000,
    merge(flaps(0, 4000, 1, 0.35), { root: { y: [k(0, 0), k(2000, -8, "inOut"), k(4000, 0, "inOut")] } }),
    { faces: faces([0, face("closed", "soft")], [3400, rest]), pose: 600 },
  ),
  // 30 s without a touch: a quick flutter around.
  attention: clip(
    2000,
    merge(flaps(0, 2000, 9, 0.25), path([[0, 0, 0], [400, 20, -10], [800, -20, -14], [1300, 14, -6], [2000, 0, 0]])),
    { faces: faces([0, face("wide", "grin")], [800, happy]), pose: 400 },
  ),
};

const journey: Rig = { id: "journey", viewBox: "0 0 200 200", Art, clips, gesture, face: rest };

export default journey;
