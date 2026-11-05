/**
 * What Which Is Heavier? (#67, `balance_equation:heavier`) puts on Pixel's seesaw (contract
 * `docs/curriculum/delivery/wave-1b.md` E9). The seesaw is the measuring tool: the child puts both
 * things on its pans and reads which side goes down.
 *
 * Two sorts of thing, never mixed on one item (`content/index.ts` `checkKind`):
 *   - named objects, the congruent warm-up rungs. Each weighs the same on every item it is in, in whole
 *     masses 1 to 4 that follow what the thing really weighs, lightest first, so a child who knows a
 *     coconut is heavier than a leaf is never told otherwise by the seesaw. Objects of one mass (the
 *     feather, the leaf and the nut) really are near enough in weight to balance;
 *   - closed containers, drawn at sizes chosen apart from what they hold, so only the seesaw tells. Their
 *     mass is the item's own (1 to 4), and they carry every item of the kind's hardest third.
 *
 * An item's `objects` are its left and right things; its `left` and `right` numbers are their masses.
 * Pure data, imported by the content rules and the renderer alike.
 */

/** The named objects and their fixed masses (whole numbers 1 to 4), lightest first. */
export const HEAVIER_OBJECTS: Readonly<Record<string, number>> = {
  feather: 1,
  leaf: 1,
  nut: 1,
  banana: 2,
  mango: 2,
  pineapple: 3,
  coconut: 3,
  stone: 4,
};

/** The closed containers, whose contents (and so their mass) are hidden: only the seesaw tells. */
export const HEAVIER_CONTAINERS: readonly string[] = ["basket", "sack", "box"];

/** The lightest and heaviest mass a thing on the seesaw can have. */
export const HEAVIER_MASS_MIN = 1;
export const HEAVIER_MASS_MAX = 4;
