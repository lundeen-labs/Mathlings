/**
 * The six Wave B reading boards and the map from a reading item's type to its board, so the player can
 * mount `READING_BOARDS[item.type]` for any `ReadingItem`. Adding a reading kind is a new board file plus one
 * line here; the `Record` type makes a missing kind a compile error.
 */

import type { ComponentType } from "react"; // the type of a React component
import type { ReadingItem } from "../../content/readingKinds"; // the reading item union
import LetterGarden from "./LetterGarden"; // R07 letter_match
import RhymePairs from "./RhymePairs"; // R01 rhyme_pair
import SoundBoxes from "./SoundBoxes"; // R05 sound_boxes
import SoundSort from "./SoundSort"; // R04 sound_sort
import SyllableClaps from "./SyllableClaps"; // R02 syllable_clap
import TileBuilder from "./TileBuilder"; // R08 tile_build
import type { ReadingBoardProps } from "./types"; // the props every board takes

export { LetterGarden, RhymePairs, SoundBoxes, SoundSort, SyllableClaps, TileBuilder }; // each board by name
export type { ReadingBoardProps } from "./types"; // the shared props, for the player that mounts a board

/**
 * Each reading item type's board. Each board takes the props of its own kind, so the map holds them under
 * the widened `ReadingBoardProps<any>`; the player passes the item whose type picked the board.
 */
export const READING_BOARDS: Record<ReadingItem["type"], ComponentType<ReadingBoardProps<any>>> = { // one board per reading item type
  rhyme_pair: RhymePairs, // Rhyme Pairs
  syllable_clap: SyllableClaps, // Syllable Claps
  sound_sort: SoundSort, // Sound Sort
  sound_boxes: SoundBoxes, // Sound Boxes
  letter_match: LetterGarden, // Letter Garden
  tile_build: TileBuilder, // Tile Builder
};
