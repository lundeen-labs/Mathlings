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
 *   world    `worldLines()` (world/state.ts): Newton's World map hello, each land page's host line and the
 *            host's line at both ends of all 19 paths (38 signpost lines), in the host's voice
 *   name     `nameLinePieces()` (profile/nameLines.ts): the words before and after the child's name, and each
 *            name line said without a name; the name itself is never rendered (it stays on the device)
 *   map      `mapLines()` (worldmap/mapLines.ts): the Jungle map's own lines (Newton's pick, the spoken labels)
 *   session  `sessionLines()` (shell/sessionLines.ts): the learning session's own lines (the easier-way offer)
 *   hosted   `hostedAskLines(items)` (shell/sessionLines.ts): a warm-up's ask where it names the host's board
 *            ("Put 6 bananas on the raft!"), in the item's guide's voice. Its own kind, not "ask": it is new
 *            copy for a legacy item, so the frozen-copy guard (lines.test.ts) does not hold it to the manifest.
 *   numeral  `numeralLines()` (audio/numerals.ts): the numerals 1-10 a `NumberChoice` says when a tile is
 *            picked by pointer, in the voice of every guide who hosts a numeral-choice kind
 * Items come from `CONTENT`, the finite pool `shell/session.ts` serves, so the
 * set is closed: a content change without a re-render fails `lines.test.ts`.
 * An item's ask and praise are listed at every tier its kind can be played at
 * (`tiersFor`), and its abstract hints only when the abstract tier is one of them.
 */

import type { Activity } from "../core/types";
import { kindKey, tiersFor } from "../core/kind";
import { CONTENT } from "../content/index";
import { PRODUCIBLE_STRATEGIES } from "../content/kinds"; // the strategies a kind's praise can name
import { hintsFor } from "../content/hintLibrary";
import { CORRECTIONS } from "../content/misconceptions";
import { guideFor, HINT_GUIDE } from "../game/guides";
import { TAP_ME_LINE } from "../player/guideTalk"; // the guide's offer to explain again
import { praiseFor, storyFor } from "../game/story";
import { abstractHint, answeredOnPad } from "../manipulatives/abstractSentence";
import { allStoryBeats, beatSpeech } from "../story/progress";
import { worldLines } from "../world/state"; // every line the World map, land pages and signposts speak
import { nameLinePieces } from "../profile/nameLines"; // the pieces of the lines that carry the child's name
import { mapLines } from "../worldmap/mapLines"; // the Jungle map's own lines
import { hostedAskLines, sessionLines } from "../shell/sessionLines"; // the learning session's own lines, and warm-ups' asks on a host's board
import { CHUNK_FAILED_LINE, CHUNK_FAILED_SPEAKER } from "../shell/chunkLine"; // the "did not load" card's spoken words
import { narrationLineId, normalizeNarrationText } from "./lineId";
import { numeralLines } from "./numerals"; // the numerals a NumberChoice says when a tile is picked

// "world": a line the World's screens speak; "name": a piece of a line around the child's name;
// "map": a line of the Jungle map's own; "session": a line of the learning session's own; "hosted": a
// warm-up's ask naming the board of the place that hosts it; "numeral": a numeral said as it is picked.
type NarrationLineKind = "ask" | "nudge" | "praise" | "hint" | "correction" | "story" | "world" | "name" | "map" | "session" | "hosted" | "numeral";

interface NarrationLine {
  /** Stable id: a short hash of the speaker and the normalised text (see `narrationLineId`). */
  id: string;
  /** The text exactly as spoken, whitespace-normalised. */
  text: string;
  /** Who says it: the voice it is rendered in and the face that lip-syncs it. */
  speaker: string;
  /** Every source that can speak this text (a hint can repeat across items). */
  kinds: NarrationLineKind[];
}

const HINT_RUNGS = ["nudge", "strategy", "narrowed", "worked"] as const;

/** Every string the app can speak, with its speaker, deduplicated by id, in a stable order. */
export function allNarrationLines(items: readonly Activity[] = CONTENT): NarrationLine[] {
  const byId = new Map<string, NarrationLine>();

  const add = (raw: string, speaker: string, kind: NarrationLineKind): void => {
    const text = normalizeNarrationText(raw);
    if (text === "") return;
    const id = narrationLineId(text, speaker);
    const existing = byId.get(id);
    if (existing === undefined) {
      byId.set(id, { id, text, speaker, kinds: [kind] });
      return;
    }
    if (existing.text !== text || existing.speaker !== speaker) {
      throw new Error(`Narration id collision: "${existing.text}" and "${text}" both hash to ${id}`);
    }
    if (!existing.kinds.includes(kind)) existing.kinds.push(kind);
  };

  for (const item of items) {
    const guide = guideFor(item);
    add(TAP_ME_LINE, guide, "nudge"); // the guide offers to explain again after quiet time
    // The ask as it is shown at every tier the item can be played at (tapping the guide says it again).
    const tiers = tiersFor(item);
    const strategies = PRODUCIBLE_STRATEGIES[kindKey(item)] ?? []; // the praise can name how the answer was reached
    for (const level of tiers) {
      const ask = storyFor(item, level).ask;
      add(ask, guide, "ask");
      for (const firstTry of [true, false]) {
        add(praiseFor(item, firstTry, level), guide, "praise");
        for (const strategy of strategies) add(praiseFor(item, firstTry, level, strategy), guide, "praise");
      }
    }
    const hints = hintsFor(item);
    const onPad = answeredOnPad(item) && tiers.includes("abstract"); // only a spatial item is answered on the pad, and a judge card never is
    // A spatial item played only as its sentence ("? − 1 = 5") never shows a board, so its board rungs are never said.
    const onBoard = !answeredOnPad(item) || tiers.some((t) => t !== "abstract");
    for (const rung of HINT_RUNGS) {
      if (onBoard) add(hints[rung].speech, HINT_GUIDE, "hint");
      // On the abstract pad the rung is re-said about the sentence.
      if (onPad) add(abstractHint(item, hints[rung]).speech, HINT_GUIDE, "hint");
    }
  }
  for (const tag of Object.keys(CORRECTIONS).sort()) add(CORRECTIONS[tag].speech, HINT_GUIDE, "correction");
  for (const beat of allStoryBeats()) add(beatSpeech(beat), beat.speaker, "story");
  for (const line of worldLines()) add(line.text, line.speaker, "world"); // the World's hello, host lines and signpost lines
  for (const piece of nameLinePieces()) add(piece.text, piece.speaker, "name"); // the words around the child's name, and each line without it
  for (const line of mapLines()) add(line.text, line.speaker, "map"); // the Jungle map's own lines
  for (const line of sessionLines()) add(line.text, line.speaker, "session"); // the learning session's own lines
  add(CHUNK_FAILED_LINE, CHUNK_FAILED_SPEAKER, "session"); // the play screen's card when its part did not load
  for (const line of hostedAskLines(items)) add(line.text, line.speaker, "hosted"); // warm-ups' asks on another place's board
  for (const line of numeralLines()) add(line.text, line.speaker, "numeral"); // a picked numeral, said by the guide who asked

  return [...byId.values()].sort((a, b) => (a.text < b.text ? -1 : a.text > b.text ? 1 : a.speaker < b.speaker ? -1 : a.speaker > b.speaker ? 1 : 0));
}
