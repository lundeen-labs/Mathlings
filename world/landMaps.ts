/**
 * Each land's painted adventure map (beyond the Jungle, whose map is `worldmap/journey.ts`): the chosen painting and,
 * for each of the land's places, the spot painted for its guide to stand on. The numbers live in `land-maps.json`,
 * which the art pipeline (`scripts/sprites/pack.py land`) reads too, so the motion mask keeps every stage still.
 * A land without an entry has no painting yet and its page shows its areas as cards.
 */

import { BANNER_PX, fitBox, type MapFrame, type PaintRect, type Point } from "../worldmap/journey";
import maps from "./land-maps.json";

/** One land's map: its painting's size in pixels and each place's stage on it. */
export interface LandMap {
  /** The land this map belongs to. */
  landId: string;
  /** The painting's width in pixels. */
  width: number;
  /** The painting's height in pixels. */
  height: number;
  /** For each place id, where its guide's feet rest on the painting, in painting pixels. */
  stages: Record<string, Point>;
}

/** A guide's height as a share of the painting's width (the Jungle's wide map uses 0.1). */
export const LAND_GUIDE_SHARE = 0.09;

/** Screen room a land's map keeps clear on each side, in CSS px (header and host above, signposts at the edges). */
export interface LandInsets {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

/**
 * The map of one land, or null when it has no painting yet. Input: the land's id. Returns its painting's size and
 * stages, read from `land-maps.json` (the JSON's `_doc` key is skipped by never being a land id).
 */
export function landMap(landId: string): LandMap | null {
  const entry = (maps as Record<string, unknown>)[landId]; // this land's row, if it has one
  if (landId.startsWith("_") || !entry || typeof entry !== "object") return null; // no painting yet
  const m = entry as { width: number; height: number; stages: Record<string, Point> }; // the row's shape (land-maps.json)
  return { landId, width: m.width, height: m.height, stages: m.stages }; // the map
}

/** The URL of a land's painting (packed by `pack.py land`). */
export function landMapUrl(landId: string): string {
  return `${import.meta.env.BASE_URL}sprites/lands/${landId}/map.webp`; // public/sprites/lands/<land>/map.webp
}

/** The URL of a land's motion mask (red water ripples, green leaves sway, stages held still). */
export function landMaskUrl(landId: string): string {
  return `${import.meta.env.BASE_URL}sprites/lands/${landId}/mask_map.webp`; // public/sprites/lands/<land>/mask_map.webp
}

/**
 * Where a land's painting goes on screen so every guide, its stage and the card over its head fit between the insets,
 * as large as possible. Inputs: the map, the screen box's size in CSS px and the insets. Returns the painting's
 * rectangle in CSS px of that box (the painting continues past it as its mirror image, so nothing is left blank).
 */
export function landPlacement(map: LandMap, viewW: number, viewH: number, insets: LandInsets): PaintRect {
  const guide = LAND_GUIDE_SHARE * map.width; // a guide's height in painting pixels
  const pts = Object.values(map.stages); // every stage
  const box = {
    x0: Math.min(...pts.map((p) => p.x)) - guide * 0.6, // room for the leftmost guide's body and card
    x1: Math.max(...pts.map((p) => p.x)) + guide * 0.6, // and the rightmost
    y0: Math.min(...pts.map((p) => p.y)) - guide, // the highest guide's head
    y1: Math.max(...pts.map((p) => p.y)) + guide * 0.15, // the lowest guide's feet and shadow
  };
  const frame: MapFrame = { top: insets.top, bottom: insets.bottom, banner: BANNER_PX }; // the card over the highest guide gets its own room
  const innerW = Math.max(1, viewW - insets.left - insets.right); // width between the side insets
  const r = fitBox(box, map.width, map.height, innerW, viewH, frame); // placed in that width
  return { ...r, left: r.left + insets.left }; // shifted past the left inset
}
