/**
 * Small drawing helpers shared by the jungle scenes: leaf outlines, fern fronds and a seeded
 * number source so the "scattered" things (far tree crowns, floating motes) sit in the same place
 * on every load. Nothing here is random at run time.
 */

/** A deterministic number source (mulberry32): the same seed always draws the same scene. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const r1 = (n: number) => Math.round(n * 10) / 10;

/**
 * A tropical leaf pointing straight down from its stem at (0, 0): `len` long, `w` wide at its
 * widest. Rotate the group it sits in to point it anywhere.
 */
export function leafPath(len: number, w: number): string {
  const h = w / 2;
  return [
    "M 0,0",
    `C ${r1(h * 1.25)},${r1(len * 0.18)} ${r1(h * 1.1)},${r1(len * 0.72)} 0,${r1(len)}`,
    `C ${r1(-h * 1.1)},${r1(len * 0.72)} ${r1(-h * 1.25)},${r1(len * 0.18)} 0,0`,
    "Z",
  ].join(" ");
}

/** The midrib and side veins of `leafPath(len, w)`. */
export function leafVeins(len: number, w: number): string {
  const parts = [`M 0,${r1(len * 0.04)} L 0,${r1(len * 0.92)}`];
  for (let i = 1; i <= 4; i++) {
    const y = len * (0.16 + i * 0.15);
    const dx = (w / 2) * (0.75 - i * 0.08);
    parts.push(`M 0,${r1(y)} Q ${r1(dx * 0.5)},${r1(y + len * 0.03)} ${r1(dx)},${r1(y + len * 0.1)}`);
    parts.push(`M 0,${r1(y)} Q ${r1(-dx * 0.5)},${r1(y + len * 0.03)} ${r1(-dx)},${r1(y + len * 0.1)}`);
  }
  return parts.join(" ");
}

/**
 * A banana leaf: long and straight-sided, with the torn edges banana leaves get in the wind.
 * Points down from (0, 0).
 */
export function bananaLeafPath(len: number, w: number): string {
  const h = w / 2;
  const tears = 5;
  const right: string[] = [];
  const left: string[] = [];
  for (let i = 1; i <= tears; i++) {
    const y0 = (len * i) / (tears + 1);
    const y1 = y0 + len * 0.05;
    const taper = 1 - (i / (tears + 1)) * 0.5;
    right.push(`L ${r1(h * taper)},${r1(y0)} L ${r1(h * taper * 0.78)},${r1(y1)}`);
    left.unshift(`L ${r1(-h * taper * 0.78)},${r1(y1)} L ${r1(-h * taper)},${r1(y0)}`);
  }
  return `M 0,0 Q ${r1(h)},${r1(len * 0.05)} ${r1(h)},${r1(len * 0.12)} ${right.join(" ")} Q ${r1(h * 0.4)},${r1(len * 0.97)} 0,${r1(len)} Q ${r1(-h * 0.4)},${r1(len * 0.97)} ${r1(-h * 0.5)},${r1(len * 0.9)} ${left.join(" ")} L ${r1(-h)},${r1(len * 0.12)} Q ${r1(-h)},${r1(len * 0.05)} 0,0 Z`;
}

/**
 * A fern frond rising from (0, 0) and curving to one side: a stem and pairs of leaflets that
 * shrink toward the tip. Returns the stem path and one leaflet path per side and step.
 */
export function fernFrond(len: number, bend: number): { stem: string; leaflets: string[] } {
  const steps = 9;
  const leaflets: string[] = [];
  const point = (t: number) => ({ x: bend * t * t, y: -len * t });
  for (let i = 1; i <= steps; i++) {
    const t = i / (steps + 1);
    const p = point(t);
    const size = len * 0.15 * (1 - t * 0.7);
    for (const side of [-1, 1]) {
      const tipX = p.x + side * size;
      const tipY = p.y - size * 0.35;
      leaflets.push(
        `M ${r1(p.x)},${r1(p.y)} Q ${r1(p.x + side * size * 0.5)},${r1(p.y - size * 0.55)} ${r1(tipX)},${r1(tipY)} Q ${r1(p.x + side * size * 0.45)},${r1(p.y + size * 0.05)} ${r1(p.x)},${r1(p.y)} Z`,
      );
    }
  }
  const tip = point(1);
  const mid = point(0.5);
  return { stem: `M 0,0 Q ${r1(mid.x)},${r1(mid.y)} ${r1(tip.x)},${r1(tip.y)}`, leaflets };
}

/** A four-pointed sparkle star centred on (cx, cy). */
export function sparklePath(cx: number, cy: number, r: number): string {
  const s = r * 0.28;
  return `M ${r1(cx)},${r1(cy - r)} Q ${r1(cx + s)},${r1(cy - s)} ${r1(cx + r)},${r1(cy)} Q ${r1(cx + s)},${r1(cy + s)} ${r1(cx)},${r1(cy + r)} Q ${r1(cx - s)},${r1(cy + s)} ${r1(cx - r)},${r1(cy)} Q ${r1(cx - s)},${r1(cy - s)} ${r1(cx)},${r1(cy - r)} Z`;
}
