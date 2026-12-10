/**
 * Every cast member's background story, joined from the three land groups. Input: none. `BACKSTORIES[id]`
 * gives one animal's story; `backstoryOf(id)` does the same as a function. Changes nothing.
 */

import type { Backstory } from "../backstory"; // the shape and the writing rules
import type { CastId } from "../types"; // every animal of every land
import { GROUP_A } from "./groupA"; // Jungle, Coral Reef, Sky Isles, Sunny Desert
import { GROUP_B } from "./groupB"; // Snowy Mountains, Sunny Savanna, Polar Ice, Starlit Space, Word Waterfall
import { GROUP_C } from "./groupC"; // Alphabet Orchard, Storybook Town, Discovery Grove, Tinker Canyon, Rainy Wetlands

/** Every story in land order (the order the groups list them). */
export const ALL_BACKSTORIES: readonly Backstory[] = [...GROUP_A, ...GROUP_B, ...GROUP_C];

/** One story per cast id. */
export const BACKSTORIES = Object.fromEntries(ALL_BACKSTORIES.map((b) => [b.id, b])) as Record<CastId, Backstory>;

/** One animal's story. Input: a cast id. Returns its background story. */
export function backstoryOf(id: CastId): Backstory {
  return BACKSTORIES[id];
}
