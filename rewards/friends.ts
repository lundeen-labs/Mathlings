/**
 * Jungle Friends: the collection as friendships with Tyler's ten jungle animals. A friendship grows
 * one heart for each skill the child masters that this animal cares about, so it is earned only by
 * genuine progress and is the same on every device for the same progress (no randomness, no loot,
 * no timers).
 *
 * The earned ids stored on devices are the eight Mathling ids (`MATHLINGS`, one per skill), so
 * every friendship is read from those ids: progress saved before the jungle revamp still loads and
 * shows the same friendships.
 *
 * Which skills grow which friendship (the plan's cast table, `docs/plans/2026-10-16-jungle-revamp.md`):
 * the four station guides grow with their station's skills; Newton, the host and math mentor, with
 * the four big checkpoints (the skill graph's gateway skills); Echo the Parrot with the skills that
 * are about maths words (how many, more and less, equals); Palette the Toucan with the first skill
 * of each station, where each picture starts; Sage the Jaguar with the last skill of each station,
 * where each story ends; Zen the Sloth with the skills that take patient, careful building (make
 * ten, teen numbers, tens and ones); and Journey the Butterfly, who celebrates growth, with every
 * skill.
 */

import type { JungleId } from "../game/characters/types"; // a jungle companion (the region guides and friends are all from the Jungle)
import { MATHLINGS, type Mathling, REGIONS } from "./catalog";

export interface Friend {
  animal: JungleId;
  /** The Mathling ids (one per skill) whose mastery grows this friendship, one heart each. */
  mathlingIds: readonly string[];
  /** How the friendship grows, in a sentence a grown-up can read to a child. */
  grows: string;
}

/** Every jungle friend, in the order the Jungle Friends screen shows them. */
export const FRIENDS: readonly Friend[] = [
  { animal: "newton", mathlingIds: ["tally", "sumo", "rodney", "equa"], grows: "Newton grows closer at each of the four big checkpoints." },
  { animal: "beaker", mathlingIds: ["tally", "howmany", "moreless"], grows: "Beaker grows closer with each Banana Grove skill." },
  { animal: "rhythm", mathlingIds: ["tenny", "sumo"], grows: "Rhythm grows closer with each Lily Pond skill." },
  { animal: "atlas", mathlingIds: ["teenie", "rodney"], grows: "Atlas grows closer with each Tower Cliffs skill." },
  { animal: "pixel", mathlingIds: ["equa"], grows: "Pixel grows closer with the Seesaw River skill." },
  { animal: "echo", mathlingIds: ["howmany", "moreless", "equa"], grows: "Echo grows closer with each maths word you learn: how many, more and less, equals." },
  { animal: "palette", mathlingIds: ["tally", "tenny", "teenie", "equa"], grows: "Palette grows closer with the first skill of each place." },
  { animal: "sage", mathlingIds: ["moreless", "sumo", "rodney", "equa"], grows: "Sage grows closer with the last skill of each place, where its story ends." },
  { animal: "zen", mathlingIds: ["tenny", "teenie", "rodney"], grows: "Zen grows closer with the skills that take careful building." },
  { animal: "journey", mathlingIds: MATHLINGS.map((m) => m.id), grows: "Journey grows closer with every skill you master." },
];

/** Hearts earned with this friend: how many of its skills are mastered. Whole numbers only. */
export function friendshipHearts(friend: Friend, owned: ReadonlySet<string>): number {
  return friend.mathlingIds.reduce((n, id) => (owned.has(id) ? n + 1 : n), 0);
}

/** The friend whose station a mastered skill belongs to: the animal of the friendship moment. */
export function guideForMathling(mathling: Mathling): JungleId {
  return REGIONS.find((r) => r.id === mathling.region)?.guide ?? "newton";
}

/** Each skill as the thing a child practises, for "you kept practising ..." and "master ... to meet". */
export const PRACTICE: Record<string, string> = {
  tally: "counting",
  howmany: "counting how many in all",
  moreless: "more and less",
  tenny: "making ten",
  sumo: "adding within 20",
  teenie: "teen numbers",
  rodney: "tens and ones",
  equa: "the equals sign",
};

/** The concepts (from the Mathling catalog) that grow a friendship, in catalog order. */
export function friendConcepts(friend: Friend): string[] {
  return MATHLINGS.filter((m) => friend.mathlingIds.includes(m.id)).map((m) => m.concept);
}
