/**
 * The look of every piece and slot — hand-built SVG, no image assets. Each skin is
 * a distinct SHAPE as well as a colour (Okabe-Ito, deuteranopia-safe), so nothing
 * is told apart by hue alone: berries are round with a leaf, blocks are cubes,
 * towers are ten stacked cubes (the "ten" is visible, not implied), the frog has
 * eyes, stones are flat ovals.
 *
 * The pictorial tier draws the same pieces as plain marks on white, in ink line:
 * a dot for a counter or stone (a locked pre-fill is a light dot with a dashed
 * ring), a stick with ten notches for a ten, a small square for a one, a ringed pin
 * for the number-line marker. Slots become thin ink outlines and number-line ticks
 * become tick marks — a drawing of the same scene, not a new one.
 */

import type { SnapTarget } from "../interaction/scene";
import type { PieceSkin } from "./story";

const INK = "#1f2937";

export function PieceArt({
  skin,
  w,
  h,
  locked = false,
  caption,
}: {
  skin: PieceSkin;
  w: number;
  h: number;
  locked?: boolean;
  caption?: string;
}) {
  const r = Math.min(w, h) / 2;
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true" style={{ overflow: "visible", display: "block" }}>
      {skin === "berry" && (
        <g>
          <circle
            cx={w / 2}
            cy={h / 2 + 1}
            r={r - 1.5}
            fill={locked ? "#56B4E9" : "#0072B2"}
            stroke={INK}
            strokeWidth={2}
            strokeDasharray={locked ? "4 3" : undefined}
          />
          <ellipse cx={w / 2 - r * 0.35} cy={h / 2 - r * 0.3} rx={r * 0.28} ry={r * 0.18} fill="#ffffff" opacity={0.75} />
          {!locked && (
            <path
              d={`M ${w / 2} ${h / 2 - r + 3} q ${r * 0.5} ${-r * 0.55} ${r * 0.85} ${-r * 0.2} q ${-r * 0.45} ${r * 0.35} ${-r * 0.85} ${r * 0.2} z`}
              fill="#009E73"
              stroke={INK}
              strokeWidth={1.2}
            />
          )}
          {/* three-point crown — the blueberry's blossom end */}
          <path
            d={`M ${w / 2 - 4} ${h / 2 + r * 0.45} l 4 -3 l 4 3`}
            stroke={INK}
            strokeWidth={1.4}
            fill="none"
            strokeLinecap="round"
          />
        </g>
      )}
      {skin === "block" && (
        <g>
          <rect x={1} y={1} width={w - 2} height={h - 2} rx={4} fill="#E69F00" stroke={INK} strokeWidth={2} />
          <rect x={4} y={4} width={w - 8} height={(h - 8) * 0.35} rx={2} fill="#ffffff" opacity={0.35} />
        </g>
      )}
      {skin === "tower" && (
        <g>
          {Array.from({ length: 10 }, (_, i) => {
            const seg = (h - 2) / 10;
            return (
              <rect
                key={i}
                x={1}
                y={1 + i * seg}
                width={w - 2}
                height={seg}
                rx={2}
                fill="#CC79A7"
                stroke={INK}
                strokeWidth={1.5}
              />
            );
          })}
        </g>
      )}
      {skin === "frog" && (
        <g>
          <ellipse cx={w / 2} cy={h / 2 + 3} rx={r} ry={r * 0.8} fill="#009E73" stroke={INK} strokeWidth={2} />
          <circle cx={w / 2 - r * 0.45} cy={h / 2 - r * 0.45} r={r * 0.32} fill="#ffffff" stroke={INK} strokeWidth={1.5} />
          <circle cx={w / 2 + r * 0.45} cy={h / 2 - r * 0.45} r={r * 0.32} fill="#ffffff" stroke={INK} strokeWidth={1.5} />
          <circle cx={w / 2 - r * 0.45} cy={h / 2 - r * 0.4} r={r * 0.13} fill={INK} />
          <circle cx={w / 2 + r * 0.45} cy={h / 2 - r * 0.4} r={r * 0.13} fill={INK} />
          <path d={`M ${w / 2 - r * 0.4} ${h / 2 + r * 0.25} q ${r * 0.4} ${r * 0.35} ${r * 0.8} 0`} stroke={INK} strokeWidth={1.6} fill="none" strokeLinecap="round" />
        </g>
      )}
      {skin === "stone" && (
        <g>
          <ellipse cx={w / 2} cy={h / 2 + 1} rx={r - 1} ry={(r - 1) * 0.82} fill="#8E9AAF" stroke={INK} strokeWidth={2} />
          <ellipse cx={w / 2 - r * 0.3} cy={h / 2 - r * 0.25} rx={r * 0.3} ry={r * 0.15} fill="#ffffff" opacity={0.45} />
        </g>
      )}
      {skin === "dot" && (
        <circle
          cx={w / 2}
          cy={h / 2}
          r={r - 1.5}
          fill={locked ? "#56B4E9" : "#0072B2"}
          stroke={INK}
          strokeWidth={2}
          strokeDasharray={locked ? "4 3" : undefined}
        />
      )}
      {skin === "stick" && (
        <g>
          <rect x={1} y={1} width={w - 2} height={h - 2} rx={2} fill="#ffffff" stroke={INK} strokeWidth={2} />
          {/* nine notches split the stick into ten ones — the ten is still countable */}
          {Array.from({ length: 9 }, (_, i) => {
            const y = 1 + ((i + 1) * (h - 2)) / 10;
            return <line key={i} x1={1} y1={y} x2={w - 1} y2={y} stroke={INK} strokeWidth={1.2} />;
          })}
        </g>
      )}
      {skin === "square" && <rect x={1} y={1} width={w - 2} height={h - 2} rx={1} fill="#ffffff" stroke={INK} strokeWidth={2} />}
      {skin === "pin" && (
        <g>
          <circle cx={w / 2} cy={h / 2} r={r - 1.5} fill="#E69F00" stroke={INK} strokeWidth={2.5} />
          <circle cx={w / 2} cy={h / 2} r={Math.max(2, r * 0.3)} fill={INK} />
        </g>
      )}
      {skin === "plain" && <circle cx={w / 2} cy={h / 2} r={r - 1} fill="#56B4E9" stroke={INK} strokeWidth={2} />}
      {caption !== undefined && (
        <text
          x={w / 2}
          y={h / 2 + 1}
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize={Math.max(10, r * 0.9)}
          fontWeight={800}
          fill="#ffffff"
          stroke={INK}
          strokeWidth={0.6}
        >
          {caption}
        </text>
      )}
    </svg>
  );
}

/** A drop slot, drawn in scene coordinates inside the stage's SVG layer. */
export function SnapArt({
  snap,
  box,
  hot,
  caption,
  pictorial = false,
}: {
  snap: SnapTarget;
  box: { w: number; h: number };
  hot: boolean;
  caption?: string;
  /** Draw the slot as a plain ink outline (the pictorial tier) instead of story art. */
  pictorial?: boolean;
}) {
  const { x, y } = snap.pos;
  const filled = snap.occupants.length > 0;
  if (pictorial) return <PictorialSnapArt snap={snap} box={box} hot={hot} caption={caption} />;
  const stroke = hot ? "#E69F00" : filled ? "#6b4f1d" : "#a08a5c";
  const strokeWidth = hot ? 4 : 2.5;

  if (snap.accepts.includes("marker")) {
    // a lily pad on the log, with its number under it
    return (
      <g className={hot ? "slot-hot" : undefined}>
        <ellipse cx={x} cy={y + 2} rx={17} ry={7} fill={filled ? "#7fd1b5" : "#bfe8d8"} stroke={hot ? "#E69F00" : "#2d6a55"} strokeWidth={hot ? 3.5 : 1.8} />
        {caption !== undefined && (
          <text x={x} y={y + 30} textAnchor="middle" fontSize={17} fontWeight={800} fill={INK}>
            {caption}
          </text>
        )}
      </g>
    );
  }

  if (snap.capacity > 1) {
    return (
      <g className={hot ? "slot-hot" : undefined}>
        <rect
          x={x - box.w / 2}
          y={y - box.h / 2}
          width={box.w}
          height={box.h}
          rx={16}
          fill={hot ? "#fff3d6" : "#fbf4e4"}
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeDasharray={filled ? undefined : "8 6"}
        />
        {caption !== undefined && (
          <text x={x} y={y - box.h / 2 - 8} textAnchor="middle" fontSize={16} fontWeight={800} fill={INK}>
            {caption}
          </text>
        )}
      </g>
    );
  }

  return (
    <g className={hot ? "slot-hot" : undefined}>
      <rect
        x={x - box.w / 2 + 2}
        y={y - box.h / 2 + 2}
        width={box.w - 4}
        height={box.h - 4}
        rx={12}
        fill={hot ? "#fff3d6" : "#f6ead0"}
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeDasharray={filled ? undefined : "6 5"}
      />
      {caption !== undefined && (
        <text x={x} y={y + box.h / 2 + 16} textAnchor="middle" fontSize={14} fontWeight={800} fill={INK}>
          {caption}
        </text>
      )}
    </g>
  );
}

/** A drop slot in the pictorial tier: thin ink lines on white, a tick mark on a number line. */
function PictorialSnapArt({
  snap,
  box,
  hot,
  caption,
}: {
  snap: SnapTarget;
  box: { w: number; h: number };
  hot: boolean;
  caption?: string;
}) {
  const { x, y } = snap.pos;
  const filled = snap.occupants.length > 0;
  const stroke = hot ? "#E69F00" : INK;
  const strokeWidth = hot ? 4 : 2;

  if (snap.accepts.includes("marker")) {
    return (
      <g className={hot ? "slot-hot" : undefined}>
        <line x1={x} y1={y - 12} x2={x} y2={y + 12} stroke={stroke} strokeWidth={hot ? 4 : 2.5} strokeLinecap="round" />
        {caption !== undefined && (
          <text x={x} y={y + 30} textAnchor="middle" fontSize={17} fontWeight={800} fill={INK}>
            {caption}
          </text>
        )}
      </g>
    );
  }

  const zone = snap.capacity > 1;
  return (
    <g className={hot ? "slot-hot" : undefined}>
      <rect
        x={x - box.w / 2 + (zone ? 0 : 2)}
        y={y - box.h / 2 + (zone ? 0 : 2)}
        width={box.w - (zone ? 0 : 4)}
        height={box.h - (zone ? 0 : 4)}
        rx={zone ? 8 : 4}
        fill="#ffffff"
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeDasharray={filled ? undefined : "6 5"}
      />
      {caption !== undefined && (
        <text
          x={x}
          y={zone ? y - box.h / 2 - 8 : y + box.h / 2 + 16}
          textAnchor="middle"
          fontSize={zone ? 16 : 14}
          fontWeight={800}
          fill={INK}
        >
          {caption}
        </text>
      )}
    </g>
  );
}
