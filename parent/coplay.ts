/**
 * "Play together" cards for grown-ups — one per world-map region. The model is
 * Bedtime Math: a short, everyday maths conversation between a parent and child.
 * Its randomised trial (Berkowitz et al., Science 2015, 587 first graders) found
 * the largest gains for children of maths-anxious parents, and a 2018 follow-up
 * found the benefit held three years on (docs/research/2026-10-15-tooling-and-
 * competitors.md). Each card is a 1-2 minute talk prompt about real things at
 * home, a follow-up question for a bigger challenge, one sentence on the skill it
 * builds, and words of process praise to use (what the child did, never who they are).
 *
 * Content only, keyed by region id; `CoPlayCards` renders it in the grown-up hub.
 * Tests hold every region to having a card and the copy to the product rules (no
 * timers, no racing or scoring, process praise).
 */

export interface CoPlayCard {
  /** A short title for the activity. */
  title: string;
  /** The 1-2 minute talk prompt: what to set up and what to ask. */
  talk: string;
  /** A follow-up question when the child wants a bigger challenge. */
  followUp: string;
  /** One sentence on the maths skill it builds. */
  builds: string;
  /** Process praise to use: names what the child did. */
  praise: string;
}

export const COPLAY_CARDS: Record<string, CoPlayCard> = {
  number_meadow: {
    title: "Snack counting",
    talk:
      "At snack time, put some crackers or grapes on a plate. Ask: How many are there? Count them together, touching each one once, and then ask again: So how many are on the plate?",
    followUp:
      "Make another plate with a few more or a few less. Which plate has more? How do you know? What could we do to make them the same?",
    builds:
      "Counting each thing once, knowing that the last number said is how many there are, and comparing two amounts.",
    praise: "You touched each one as you counted it!",
  },
  fact_forest: {
    title: "Ten fingers",
    talk:
      "Hold up ten fingers together. Fold some down and ask: How many are up? How many are down? How many fingers are there altogether? Try a few different ways to make 10.",
    followUp:
      "You have 8 grapes and get 5 more. Can you use 2 of the 5 to make 10 first, and then count on what is left over?",
    builds: "The pairs of numbers that make 10, and adding up to 20 by making a ten first.",
    praise: "You found a way to make ten and then counted on!",
  },
  place_valley: {
    title: "Bundles of ten",
    talk:
      "Gather a handful of spoons, crayons or pasta pieces. Make bundles or piles of ten and leave the extra ones loose. Ask: How many bundles of ten? How many loose ones? So how many are there in all?",
    followUp:
      "Guess how many there are before you count. Then check by counting the tens (10, 20, 30) and then the ones. Was your guess close?",
    builds: "Seeing a two-digit number as a number of tens and a number of ones.",
    praise: "You grouped them into tens to make counting easier!",
  },
  balance_bay: {
    title: "Same on both sides",
    talk:
      "Make two piles of socks or toy blocks. Ask: Do both piles have the same amount? If not, what could you add to one pile or take from it to make them equal?",
    followUp:
      "Put 4 blocks and 2 blocks in one pile and 6 blocks in the other. Are the two sides equal? How could you show it?",
    builds: "The equals sign means \"the same amount as\" on both sides, not \"the answer comes next\".",
    praise: "You checked both sides to see if they matched!",
  },
  jaguar_rocks: {
    title: "One more, one less",
    talk:
      "Line up some spoons or toy cars. Ask: How many are there? Now add one more. How many now? Take one away. How many are there now?",
    followUp:
      "Write two numbers on scraps of paper, like 7 and 9. Which number is more? How could you show it with the spoons?",
    builds: "Knowing the number that comes one after and one before, and telling which of two numbers is more.",
    praise: "You found one more by counting on from what you had!",
  },
  hammock_hollow: {
    title: "In and out of the basket",
    talk:
      "Put 4 socks in a basket, then drop in 2 more. Ask: How many are in the basket now? Take 3 out. How many are left?",
    followUp:
      "Tip 6 socks onto the floor. How many different ways can you share them between two baskets? Is 2 and 4 the same as 4 and 2?",
    builds: "Adding to and taking from a group within 10, and seeing that two parts make one whole.",
    praise: "You kept track of the socks that went in and came out!",
  },
};

/** The card for a region, if one exists. */
export function coplayCardFor(regionId: string): CoPlayCard | undefined {
  return COPLAY_CARDS[regionId];
}
