/** A drawing helper for the jungle UI: the four-point sparkle. */

const r1 = (n: number) => Math.round(n * 10) / 10;

/** A four-pointed sparkle star centred on (cx, cy). */
export function sparklePath(cx: number, cy: number, r: number): string {
  const s = r * 0.28;
  return `M ${r1(cx)},${r1(cy - r)} Q ${r1(cx + s)},${r1(cy - s)} ${r1(cx + r)},${r1(cy)} Q ${r1(cx + s)},${r1(cy + s)} ${r1(cx)},${r1(cy + r)} Q ${r1(cx - s)},${r1(cy + s)} ${r1(cx - r)},${r1(cy)} Q ${r1(cx - s)},${r1(cy - s)} ${r1(cx)},${r1(cy - r)} Z`;
}
