/**
 * The jungle's ambient motion cycles, frame for frame from Tyler's BrainBuddies spec ("Core Jungle
 * Environment" and "Animal-Specific Props"). The spec describes each cycle as a numbered sprite
 * sequence; here every sprite becomes one keyframe pose, and the browser eases between them, so the
 * motion keeps the spec's beats without the jerk of swapping whole images.
 *
 * These numbers are the only definition: `environmentCss()` writes the CSS keyframes from them and
 * the tests read them back, so the spec's frame counts cannot drift.
 */

/**
 * Gentle leaf movement, 6 frames (rotation in degrees, negative is left):
 * 1 swaying gently left, 2 slightly more left, 3 maximum left, 4 back toward centre,
 * 5 gently right, 6 returning to centre.
 */
export const LEAF_SWAY_FRAMES = [-1.5, -3.5, -6, -2.5, 2.5, 0] as const;
export const LEAF_SWAY_MS = 6000;

/**
 * Ambient light filtering, 4 phases (sunbeam opacity):
 * 1 normal intensity, 2 slightly brighter, 3 peak brightness, 4 returning to normal.
 */
export const SUNBEAM_PHASES = [0.42, 0.56, 0.72, 0.5] as const;
export const SUNBEAM_MS = 8000;

/**
 * Butterfly wing flap, 8 frames (how wide the wings open, 1 is spread flat):
 * 1 spread wide, 2 45 degrees up, 3 nearly closed upward, 4 closed upward, 5 opening downward,
 * 6 45 degrees down, 7 spread wide downward, 8 neutral.
 */
export const BUTTERFLY_WING_FRAMES = [1, 0.71, 0.32, 0.1, 0.32, 0.71, 1, 0.9] as const;
export const BUTTERFLY_FLAP_MS = 720;

/**
 * Tree-mounted beakers bubbling, 4 frames (bubble size, 0 is none):
 * 1 clear liquid, 2 small bubbles forming, 3 active bubbling, 4 back to gentle bubbling.
 */
export const BUBBLING_FRAMES = [0, 0.45, 1, 0.55] as const;
export const BUBBLING_MS = 2400;

/**
 * Newton's carved bark numbers appearing, 5 frames (opacity of the carved 1, 2 and 3):
 * 1 smooth bark, 2 a faint 1, 3 the 1 clearer, 4 a clear 1 and a faint 2, 5 1, 2, 3 all carved.
 * Plays once; its last frame is the resting look, so a still screen shows all three numbers.
 */
export const BARK_NUMBER_FRAMES = [
  [0, 0, 0],
  [0.3, 0, 0],
  [0.65, 0, 0],
  [1, 0.35, 0],
  [1, 1, 1],
] as const;
export const BARK_NUMBERS_MS = 3000;

/**
 * Beaker's vine laboratory setting up, 4 frames (opacity of the beakers, then of the test tubes and
 * magnifying glass): 1 empty vines, 2 beakers beginning to appear, 3 the lab taking shape,
 * 4 the complete station. Plays once; the last frame is the resting look.
 */
export const VINE_LAB_FRAMES = [
  [0, 0],
  [0.4, 0],
  [0.8, 0.35],
  [1, 1],
] as const;
export const VINE_LAB_MS = 2400;

/** Floating particles and soft glows: a slow rise and fade (ages 3-5 "ambient floating particles"). */
export const MOTE_MS = 9000;

function pct(i: number, n: number): string {
  return `${Math.round((i / n) * 10000) / 100}%`;
}

/**
 * Keyframes for a looping cycle: frame i sits at i/n of the way through, and the cycle closes on
 * frame 1 again so the loop is seamless.
 */
export function loopKeyframes(name: string, frames: readonly string[]): string {
  const n = frames.length;
  const stops = frames.map((f, i) => `${pct(i, n)} { ${f} }`);
  stops.push(`100% { ${frames[0]} }`);
  return `@keyframes ${name} { ${stops.join(" ")} }`;
}

/** Keyframes for a one-shot sequence: first frame at 0%, last frame at 100%. */
export function onceKeyframes(name: string, frames: readonly string[]): string {
  const n = frames.length - 1;
  return `@keyframes ${name} { ${frames.map((f, i) => `${pct(i, n)} { ${f} }`).join(" ")} }`;
}

/**
 * Every environment animation as CSS. Each class only animates; its resting look is the plain
 * attribute on the element, which is also what a still screen shows: the global reduced-motion
 * switch in `src/index.css` cuts every animation to its end, and `[data-still="true"]` (reduced
 * motion or calm mode, set by the backdrop and the map) removes them outright.
 */
export function environmentCss(): string {
  const bark = BARK_NUMBER_FRAMES.map((f) => f);
  const lab = VINE_LAB_FRAMES.map((f) => f);
  return [
    loopKeyframes(
      "jg-leaf-sway",
      LEAF_SWAY_FRAMES.map((deg) => `transform: rotate(${deg}deg);`),
    ),
    loopKeyframes(
      "jg-sunbeam",
      SUNBEAM_PHASES.map((o) => `opacity: ${o};`),
    ),
    loopKeyframes(
      "jg-wing",
      BUTTERFLY_WING_FRAMES.map((s) => `transform: scaleX(${s});`),
    ),
    loopKeyframes(
      "jg-bubble",
      BUBBLING_FRAMES.map((s) => `transform: translateY(${Math.round((1 - s) * 6)}px) scale(${s}); opacity: ${s === 0 ? 0 : 1};`),
    ),
    ...[0, 1, 2].map((d) => onceKeyframes(`jg-bark-${d + 1}`, bark.map((f) => `opacity: ${f[d]};`))),
    ...[0, 1].map((d) => onceKeyframes(`jg-lab-${d + 1}`, lab.map((f) => `opacity: ${f[d]};`))),
    "@keyframes jg-mote { 0% { transform: translate(0, 0); opacity: 0; } 15% { opacity: 1; } 85% { opacity: 0.9; } 100% { transform: translate(18px, -90px); opacity: 0; } }",
    "@keyframes jg-flight { 0%, 100% { transform: translate(0, 0) rotate(-4deg); } 25% { transform: translate(60px, -26px) rotate(6deg); } 50% { transform: translate(110px, 8px) rotate(-2deg); } 75% { transform: translate(46px, 30px) rotate(5deg); } }",
    "@keyframes jg-ripple { 0% { transform: scale(0.4); opacity: 0.7; } 100% { transform: scale(1.6); opacity: 0; } }",
    "@keyframes jg-flow { 0% { transform: translateX(0); } 100% { transform: translateX(-120px); } }",
    "@keyframes jg-twinkle { 0%, 100% { transform: scale(0.6) rotate(0deg); opacity: 0.5; } 50% { transform: scale(1.15) rotate(20deg); opacity: 1; } }",
    `.jg-sway { transform-box: fill-box; animation: jg-leaf-sway ${LEAF_SWAY_MS}ms ease-in-out infinite; }`,
    ".jg-sway-top { transform-origin: 50% 0%; }",
    ".jg-sway-base { transform-origin: 50% 100%; }",
    `.jg-beam { animation: jg-sunbeam ${SUNBEAM_MS}ms ease-in-out infinite; }`,
    `.jg-wing { transform-box: fill-box; animation: jg-wing ${BUTTERFLY_FLAP_MS}ms linear infinite; }`,
    ".jg-wing-l { transform-origin: 100% 50%; }",
    ".jg-wing-r { transform-origin: 0% 50%; }",
    ".jg-flight { animation: jg-flight 16s ease-in-out infinite; }",
    `.jg-bubble { transform-box: fill-box; transform-origin: 50% 100%; animation: jg-bubble ${BUBBLING_MS}ms ease-in-out infinite; }`,
    ...[1, 2, 3].map((d) => `.jg-bark-${d} { animation: jg-bark-${d} ${BARK_NUMBERS_MS}ms ease-out both; }`),
    ...[1, 2].map((d) => `.jg-lab-${d} { animation: jg-lab-${d} ${VINE_LAB_MS}ms ease-out both; }`),
    `.jg-mote { animation: jg-mote ${MOTE_MS}ms ease-in-out infinite; }`,
    ".jg-ripple { transform-box: fill-box; transform-origin: center; animation: jg-ripple 3.2s ease-out infinite; }",
    ".jg-flow { animation: jg-flow 6s linear infinite; }",
    ".jg-twinkle { transform-box: fill-box; transform-origin: center; animation: jg-twinkle 1.8s ease-in-out infinite; }",
    ".jg-layer { transition: transform 900ms cubic-bezier(.22,.9,.3,1); will-change: transform; }",
    '[data-still="true"] .jg-sway, [data-still="true"] .jg-beam, [data-still="true"] .jg-wing, [data-still="true"] .jg-flight, [data-still="true"] .jg-bubble, [data-still="true"] .jg-mote, [data-still="true"] .jg-ripple, [data-still="true"] .jg-flow, [data-still="true"] .jg-twinkle, [data-still="true"] [class*="jg-bark-"], [data-still="true"] [class*="jg-lab-"] { animation: none; }',
    '[data-still="true"] .jg-layer { transition: none; }',
  ].join("\n");
}
