/**
 * The shared drawing kit every jungle animal is built from, so all ten share one style: one ink
 * outline weight, the same big glossy eyes with blink lids, the same mouths, cheeks, shine and
 * ground shadow.
 *
 * `Part` is the rig joint: a `<g>` that registers itself (with its pivot) with the character that
 * draws it, and the character writes that part's transform every animation step. Parts nest, so
 * an eye inside the head turns with the head.
 */

import { createContext, type ReactNode, useContext } from "react";
import { PALETTE } from "../palette";
import type { Face } from "./clip";

export const INK = PALETTE.ink;
export const WHITE = "#FFFFFF";
/** Outline width on the 200 unit board: about 1.4 px at 64 px and 4.5 px at 200 px. */
export const SW = 4.5;

export const line = {
  stroke: INK,
  strokeWidth: SW,
  strokeLinejoin: "round",
  strokeLinecap: "round",
} as const;

export const thin = { ...line, strokeWidth: SW * 0.6 } as const;

export type PartRegistrar = (id: string, el: SVGGElement, px: number, py: number) => () => void;

export const PartContext = createContext<PartRegistrar | null>(null);

export function Part({ id, at, children }: { id: string; at: readonly [number, number]; children: ReactNode }) {
  const register = useContext(PartContext);
  return (
    <g
      data-part={id}
      ref={(el) => {
        if (!register || !el) return;
        return register(id, el, at[0], at[1]);
      }}
    >
      {children}
    </g>
  );
}

export function Shadow({ rx = 46, y = 186 }: { rx?: number; y?: number }) {
  return (
    <Part id="shadow" at={[100, y]}>
      <ellipse cx={100} cy={y} rx={rx} ry={rx * 0.15} fill={INK} opacity={0.16} />
    </Part>
  );
}

/** A soft highlight that gives a shape its rounded, sticker-like volume. */
export function Shine({ cx, cy, rx, ry, rotate = -25 }: { cx: number; cy: number; rx: number; ry: number; rotate?: number }) {
  return (
    <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={WHITE} opacity={0.38} transform={`rotate(${rotate} ${cx} ${cy})`} />
  );
}

export function Cheek({ cx, cy, r = 8 }: { cx: number; cy: number; r?: number }) {
  return <ellipse cx={cx} cy={cy} rx={r} ry={r * 0.62} fill={PALETTE.coral} opacity={0.6} />;
}

export interface EyeProps {
  cx: number;
  cy: number;
  r: number;
  face: Face;
  uid: string;
  name: string;
  /** Skin colour of the lid that closes over the eye when it blinks. */
  lid: string;
  /** Rest direction of the pupils (rig units), e.g. a chameleon looking sideways. */
  gaze?: readonly [number, number];
  /** Colour of the happy and closed eye arcs, for an eye drawn on a dark patch. */
  arc?: string;
  /**
   * Skin colour painted behind the happy and closed arcs. A frog's eye sits on a bump that the head
   * outline crosses; without this backing the arcs merge with that outline and the eyes vanish.
   */
  arcBack?: string;
}

/**
 * A big, glossy cartoon eye. Open eyes have a dark iris with two highlights and a lid that the
 * blink closes; happy eyes are upturned arcs; closed eyes are calm downturned arcs.
 */
export function Eye({ cx, cy, r, face, uid, name, lid, gaze = [0, 0], arc = INK, arcBack }: EyeProps) {
  const back = arcBack ? <circle cx={cx} cy={cy} r={r + SW * 0.5} fill={arcBack} /> : null;
  if (face.eyes === "happy") {
    return (
      <g>
        {back}
        <path
          d={`M ${cx - r * 0.78},${cy + r * 0.25} Q ${cx},${cy - r * 0.95} ${cx + r * 0.78},${cy + r * 0.25}`}
          fill="none"
          {...line}
          stroke={arc}
          strokeWidth={SW * 1.05}
        />
      </g>
    );
  }
  if (face.eyes === "closed") {
    return (
      <g>
        {back}
        <path
          d={`M ${cx - r * 0.78},${cy - r * 0.05} Q ${cx},${cy + r * 0.7} ${cx + r * 0.78},${cy - r * 0.05}`}
          fill="none"
          {...line}
          stroke={arc}
          strokeWidth={SW * 1.05}
        />
      </g>
    );
  }
  const wide = face.eyes === "wide";
  const look = face.eyes === "look" ? [r * 0.22, -r * 0.18] : [0, 0];
  const gx = gaze[0] + (look[0] ?? 0);
  const gy = gaze[1] + (look[1] ?? 0);
  const iris = r * (wide ? 0.52 : 0.64);
  const clipId = `${uid}-eye-${name}`;
  return (
    <g>
      <defs>
        <clipPath id={clipId}>
          <circle cx={cx} cy={cy} r={r} />
        </clipPath>
      </defs>
      <circle cx={cx} cy={cy} r={r} fill={WHITE} />
      <g clipPath={`url(#${clipId})`}>
        <Part id="pupils" at={[cx, cy]}>
          <circle cx={cx + gx} cy={cy + gy + r * 0.08} r={iris} fill={INK} />
          <circle cx={cx + gx - iris * 0.36} cy={cy + gy - iris * 0.3} r={iris * 0.38} fill={WHITE} />
          <circle cx={cx + gx + iris * 0.38} cy={cy + gy + iris * 0.4} r={iris * 0.16} fill={WHITE} />
        </Part>
        <Part id="lid" at={[cx, cy - r]}>
          <rect x={cx - r - 1} y={cy - r - 1} width={r * 2 + 2} height={r * 2 + 2} fill={lid} />
          <path d={`M ${cx - r},${cy + r + 0.5} L ${cx + r},${cy + r + 0.5}`} {...thin} />
        </Part>
      </g>
      <circle cx={cx} cy={cy} r={r} fill="none" {...line} />
    </g>
  );
}

/** The shared mouth shapes; `w` is the mouth's width in rig units. */
export function Mouth({ cx, cy, w, face, inside = INK }: { cx: number; cy: number; w: number; face: Face; inside?: string }) {
  const h = w / 2;
  switch (face.mouth) {
    case "grin":
      return (
        <g>
          <path d={`M ${cx - h},${cy} Q ${cx},${cy + w * 0.95} ${cx + h},${cy} Z`} fill={inside} {...line} strokeWidth={SW * 0.8} />
          <path
            d={`M ${cx - w * 0.22},${cy + w * 0.36} Q ${cx},${cy + w * 0.2} ${cx + w * 0.22},${cy + w * 0.36} Q ${cx},${cy + w * 0.5} ${cx - w * 0.22},${cy + w * 0.36} Z`}
            fill={PALETTE.coral}
          />
        </g>
      );
    case "open":
    case "talk": {
      const ry = face.mouth === "open" ? w * 0.3 : w * 0.18;
      return (
        <g>
          <ellipse cx={cx} cy={cy + ry * 0.6} rx={w * 0.3} ry={ry} fill={inside} {...line} strokeWidth={SW * 0.8} />
          <ellipse cx={cx} cy={cy + ry * 1.1} rx={w * 0.17} ry={ry * 0.38} fill={PALETTE.coral} />
        </g>
      );
    }
    case "o":
      return <ellipse cx={cx} cy={cy + w * 0.12} rx={w * 0.15} ry={w * 0.19} fill={inside} {...line} strokeWidth={SW * 0.8} />;
    case "flat":
      return <path d={`M ${cx - w * 0.3},${cy + 3} Q ${cx},${cy} ${cx + w * 0.3},${cy + 3}`} fill="none" {...line} />;
    case "soft":
      return <path d={`M ${cx - w * 0.32},${cy} Q ${cx},${cy + w * 0.36} ${cx + w * 0.32},${cy}`} fill="none" {...line} />;
    default:
      return <path d={`M ${cx - h},${cy} Q ${cx},${cy + w * 0.55} ${cx + h},${cy}`} fill="none" {...line} />;
  }
}

/** A five-point star path centred on (cx, cy). */
export function starPath(cx: number, cy: number, r: number, inner = 0.45): string {
  const pts: string[] = [];
  for (let k = 0; k < 10; k++) {
    const rr = k % 2 === 0 ? r : r * inner;
    const a = (Math.PI / 5) * k - Math.PI / 2;
    pts.push(`${(cx + Math.cos(a) * rr).toFixed(2)},${(cy + Math.sin(a) * rr).toFixed(2)}`);
  }
  return `M ${pts.join(" L ")} Z`;
}
