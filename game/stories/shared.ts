import type { Activity } from "../../core/types";
import { boardThemeFor } from "../guides";
import type { Story } from "../story";
import {
  abstractSentence,
  answeredOnPad,
  correctEntry,
  filledSentence,
  type SpatialActivity,
} from "../../manipulatives/abstractSentence";

/** "banana" for one, "bananas" for more. */
export function plural(n: number, one: string, many: string): string {
  return n === 1 ? one : many;
}

/** The ask at the abstract tier, the same for every spatial family: the number in the box. */
export function abstractStory(): Story {
  return { ask: "Can you help me? What number goes in the box?", icon: "🔢", prop: "plain", pieces: "numbers" };
}

/**
 * The praise at the abstract tier: it names the step and shows the finished sentence. Only for an item
 * answered on the pad (`answeredOnPad`): a judge card (Fair Seesaw?) has no box to fill, so its family
 * praises its own sentence tier, and asking here for one throws, naming the item.
 */
export function abstractPraise(activity: SpatialActivity, lead: string): string {
  if (!answeredOnPad(activity)) throw new Error(`${activity.id}: judged, not answered on the pad, so it has no abstract praise of the pad's`);
  const sentence = filledSentence(abstractSentence(activity), correctEntry(activity));
  return `${lead}You found the missing number: ${sentence}!`;
}

/**
 * Where the pieces go, in the words of the board they are drawn on: the item's own words on its own
 * board, else the host's (a warm-up drawn on another place's cells: Rhythm's raft at Lily Pond, Atlas's
 * crate at Tower Cliffs, Beaker's basket at Banana Grove), so the ask never names a basket over a raft.
 * The voice stays the item's guide, so another guide's board is "the raft", never "my raft". Inputs: the
 * activity and its own words. Changes nothing.
 */
export function onBoard(activity: Activity, own: string): string {
  const board = boardThemeFor(activity);
  if (board === boardThemeFor({ ...activity })) return own; // drawn on its own board (a plain copy carries no host)
  switch (board) {
    case "raft":
      return "on the raft";
    case "crate":
      return "in the crate";
    case "basket":
      return "in the basket";
    default:
      return own; // a board no other place draws keeps the item's own words
  }
}
