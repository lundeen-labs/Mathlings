/**
 * Narration line extraction — the single list of every string the app can speak
 * aloud. The offline renderer (`scripts/narration/render.py`) turns each line into
 * a clip in the Howler sprite, and the player (`audio/sprite.ts`) looks a line up
 * by the same id, so a line is spoken by the sprite only if it is listed here.
 *
 * Sources, mirroring exactly what `ActivityPlayer` and the feedback panels speak:
 *   ask      `storyFor(...).ask` (Pip's spoken favour, the instruction on screen)
 *   praise   `praiseFor(...)`, first-try and after-a-miss
 *   hint     `hintsFor(...)[rung].speech` for all four rungs of every item
 *   correction  `CORRECTIONS[tag].speech`
 * Items come from `CONTENT`, the finite pool `shell/session.ts` serves, so the
 * set is closed: a content change without a re-render fails `lines.test.ts`.
 */

import type { Activity } from "../core/types";
import { CONTENT } from "../content/index";
import { hintsFor } from "../content/hintLibrary";
import { CORRECTIONS } from "../content/misconceptions";
import { praiseFor, storyFor } from "../game/story";
import { narrationLineId, normalizeNarrationText } from "./lineId";

type NarrationLineKind = "ask" | "praise" | "hint" | "correction";

interface NarrationLine {
  /** Stable id: a short hash of the normalised text (see `narrationLineId`). */
  id: string;
  /** The text exactly as spoken, whitespace-normalised. */
  text: string;
  /** Every source that can speak this text (a hint can repeat across items). */
  kinds: NarrationLineKind[];
}

const HINT_RUNGS = ["nudge", "strategy", "narrowed", "worked"] as const;

/** Every string the app can speak, deduplicated by id, in a stable order. */
export function allNarrationLines(items: readonly Activity[] = CONTENT): NarrationLine[] {
  const byId = new Map<string, NarrationLine>();

  const add = (raw: string, kind: NarrationLineKind): void => {
    const text = normalizeNarrationText(raw);
    if (text === "") return;
    const id = narrationLineId(text);
    const existing = byId.get(id);
    if (existing === undefined) {
      byId.set(id, { id, text, kinds: [kind] });
      return;
    }
    if (existing.text !== text) {
      throw new Error(`Narration id collision: "${existing.text}" and "${text}" both hash to ${id}`);
    }
    if (!existing.kinds.includes(kind)) existing.kinds.push(kind);
  };

  for (const item of items) {
    add(storyFor(item).ask, "ask");
    add(praiseFor(item, true), "praise");
    add(praiseFor(item, false), "praise");
    const hints = hintsFor(item);
    for (const rung of HINT_RUNGS) add(hints[rung].speech, "hint");
  }
  for (const tag of Object.keys(CORRECTIONS).sort()) add(CORRECTIONS[tag].speech, "correction");

  return [...byId.values()].sort((a, b) => (a.text < b.text ? -1 : a.text > b.text ? 1 : 0));
}
