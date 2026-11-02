/**
 * A land's signpost arrows (design: `docs/product/world-design.md` §4, "A land's own map"): one wooden
 * arrow per path that leaves the land, at the map edge it points to (north at the top, east on the
 * right, south at the bottom, west on the left, the diagonals in their corners, the Star Rocket pad at
 * the top centre and the way back down at the bottom). Each arrow carries the neighbour's subject icon
 * and its host's face, is at least 56 px, and reads "Go east to Word Waterfall. Reading. Six places."
 * Arrows sharing an edge stack side by side; keyboard focus runs clockwise from north.
 *
 * Tapping an arrow has the host name the neighbour and its subject ("This way to Word Waterfall, for
 * reading!") and then hands the destination to the shell, which plays the trip.
 *
 * The arrows sit in a layer over their parent (which must be positioned) that lets taps through
 * everywhere except on the arrows, so they never block a station.
 */

import type { CSSProperties } from "react";
import { speakText } from "../audio/narration";
import type { Direction, Signpost } from "./graph";
import { HostFace, OKABE_ITO, SubjectIcon, tint } from "./pieces";
import { hostVoice, mapLand, shownSignposts, signpostLabel, signpostLine } from "./state";

/** The map edges an arrow can stand on. */
export type Edge = "top" | "topRight" | "right" | "bottom" | "bottomLeft" | "left";

/** Which edge each direction's arrow stands on. */
export const EDGE_OF: Record<Direction, Edge> = {
  up: "top", // the rocket pad, top centre
  north: "top", // top centre
  "north-east": "topRight", // the top-right corner
  east: "right", // the right edge, half way down
  south: "bottom", // bottom centre
  down: "bottom", // the way back down from space, bottom centre
  "south-west": "bottomLeft", // the bottom-left corner
  west: "left", // the left edge, half way down
};

/** The edges in clockwise order from the top, which is also the keyboard focus order. */
const EDGE_ORDER: readonly Edge[] = ["top", "topRight", "right", "bottom", "bottomLeft", "left"];

/** Where each edge's group of arrows sits in the layer, and which way the group stacks. */
const EDGE_CLASS: Record<Edge, string> = {
  top: "top-0 left-1/2 -translate-x-1/2 flex-row", // top centre, side by side
  topRight: "top-0 right-0 flex-row", // the top-right corner
  right: "right-0 top-1/2 -translate-y-1/2 flex-col", // right edge, one above the other
  bottom: "bottom-0 left-1/2 -translate-x-1/2 flex-row", // bottom centre, side by side
  bottomLeft: "bottom-0 left-0 flex-row", // the bottom-left corner
  left: "left-0 top-1/2 -translate-y-1/2 flex-col", // left edge, one above the other
};

/** How far each direction's arrow is turned from pointing right (east), in degrees. */
const TURN: Record<Direction, number> = {
  east: 0, // points right
  "south-west": 135, // points down and left
  south: 90, // points down
  down: 90, // points down
  west: 180, // points left
  north: -90, // points up
  up: -90, // points up (drawn as a rocket pad)
  "north-east": -45, // points up and right
};

/** The side of each arrow's box in CSS px: above the 56 px touch floor. */
export const ARROW_PX = 64; // every arrow is a 64 px square

/** The wooden arrow shape, pointing right in a 64-unit square, turned by the caller. */
const ARROW_PATH = "M4 22 H40 V10 L61 32 L40 54 V42 H4 Z"; // a shaft and a head, pointing east

/**
 * The picture of one arrow: a wooden arrow turned toward its direction, or for "up" a round launch pad
 * with an arrow pointing to the sky. Input: the direction. Returns a decorative SVG filling the button.
 */
function ArrowWood({ dir }: { dir: Direction }) {
  const wood = tint(OKABE_ITO.orange, 0.35); // light wood, from Okabe-Ito orange
  const grain = OKABE_ITO.orange; // the darker wood grain
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 64 64" className="absolute inset-0 h-full w-full overflow-visible">
      {dir === "up" && <ellipse cx={32} cy={54} rx={28} ry={8} fill={tint(OKABE_ITO.black, 0.55)} stroke="#2B2340" strokeWidth={2} />} {/* the rocket's launch pad */}
      <g transform={`rotate(${TURN[dir]} 32 32)`}>
        <path d={ARROW_PATH} fill={wood} stroke="#2B2340" strokeWidth={3} strokeLinejoin="round" /> {/* the wooden arrow */}
        <path d="M8 28 H36 M8 36 H30" stroke={grain} strokeWidth={1.5} strokeLinecap="round" opacity={0.7} /> {/* wood grain along the shaft */}
      </g>
    </svg>
  );
}

export interface SignpostsProps {
  /** The land whose map the arrows stand on. */
  landId: string;
  /** Take the path: called with the destination land id after the host has started speaking. */
  onGo: (to: string) => void;
  /** Speak the host's line when an arrow is tapped. */
  audioEnabled?: boolean;
  /** Extra offsets for an edge's group (to clear a title, a sound button or a button bar). */
  edgeStyle?: Partial<Record<Edge, CSSProperties>>;
  calm?: boolean;
  reducedMotion?: boolean;
}

/**
 * One signpost arrow button. Inputs: the land it stands on, the signpost, and what to do when tapped.
 * Returns a 64 px button labelled for a screen reader, showing the neighbour's subject icon and host face.
 */
function Arrow({ from, sign, onTap, calm, reducedMotion }: { from: string; sign: Signpost; onTap: () => void; calm: boolean; reducedMotion: boolean }) {
  const dest = mapLand(sign.to); // the neighbour's subject and host
  const upright = sign.dir === "north" || sign.dir === "south" || sign.dir === "up" || sign.dir === "down"; // a vertical arrow stacks its pictures
  return (
    <button
      type="button"
      data-testid={`signpost-${sign.to}`}
      data-dir={sign.dir}
      data-from={from}
      data-wiggle=""
      aria-label={signpostLabel(sign)} // e.g. "Go east to Word Waterfall. Reading. Six places."
      title={sign.what} // the path's name for a grown-up's mouse hover ("the river under the canopy")
      onClick={onTap} // the host speaks, then the trip
      className="pointer-events-auto relative flex shrink-0 cursor-pointer items-center justify-center border-0 bg-transparent p-0 drop-shadow-[0_2px_0_rgba(43,35,64,0.35)]"
      style={{ width: ARROW_PX, height: ARROW_PX }} // a 64 px square, over the 56 px touch floor
    >
      <ArrowWood dir={sign.dir} /> {/* the wooden arrow pointing off the map */}
      <span className={`relative flex items-center justify-center gap-0.5 ${upright ? "flex-col" : "flex-row"}`}>
        <HostFace name={dest.host.name} sprite={dest.host.sprite} size={24} calm={calm} reducedMotion={reducedMotion} /> {/* the neighbour's host */}
        <SubjectIcon subject={dest.subject} size={16} /> {/* the neighbour's subject */}
      </span>
    </button>
  );
}

/**
 * Every signpost arrow of one land, grouped by edge in a pass-through layer over the parent.
 * Inputs: see `SignpostsProps`. Returns the layer (empty when the land has no shown neighbours).
 */
export function Signposts({ landId, onGo, audioEnabled = false, edgeStyle, calm = false, reducedMotion = false }: SignpostsProps) {
  const signs = shownSignposts(landId); // the arrows drawn here, clockwise from north
  const take = (sign: Signpost) => {
    if (audioEnabled) void speakText(signpostLine(sign.to), hostVoice(landId)); // the host names the neighbour and its subject
    onGo(sign.to); // then the shell plays the trip
  };
  return (
    // A layer over the whole map that only the arrows themselves catch taps on.
    <div data-testid="signposts" data-land={landId} className="pointer-events-none absolute inset-0 z-20">
      {EDGE_ORDER.map((edge) => {
        const here = signs.filter((s) => EDGE_OF[s.dir] === edge); // the arrows on this edge, still clockwise
        if (here.length === 0) return null; // nothing on this edge
        return (
          // One edge's group; two arrows on one edge stand side by side or one above the other.
          <div key={edge} data-edge={edge} className={`absolute flex gap-1 ${EDGE_CLASS[edge]}`} style={edgeStyle?.[edge]}>
            {here.map((sign) => (
              <Arrow key={sign.to} from={landId} sign={sign} onTap={() => take(sign)} calm={calm} reducedMotion={reducedMotion} /> // one arrow
            ))}
          </div>
        );
      })}
    </div>
  );
}

/** Which edges of a land's map carry arrows, so a page can keep its own content clear of them. Input: a land id. */
export function edgesWithArrows(landId: string): Set<Edge> {
  return new Set(shownSignposts(landId).map((s) => EDGE_OF[s.dir])); // the edges in use
}
