/**
 * Every animal's background story: where it lives, how it came to help children, a true fact about its real
 * species, and a time it found something hard and got better by practising (Tyler, 2026-12-07: "Create all
 * the animal stories background").
 *
 * Words are for K-2 children read aloud by a grown-up or the narrator: short sentences, kind, no danger or
 * scary predators, process praise (practice, trying again, asking for help), never "smart" or "born good".
 * Each `fact` is true of the real species and checked against a zoo, park service, aquarium or Audubon page.
 * The stories live in one file per group of lands (`backstories/*.ts`); `backstories/index.ts` joins them and
 * `backstories.test.ts` checks every cast member has exactly one.
 */

import type { CastId } from "./types"; // every animal of every land

export interface Backstory {
  /** The cast id this story belongs to. */
  id: CastId;
  /** Where the animal lives, named from story/lands.ts (its land and place). One sentence. */
  home: string;
  /** How it came to be a helper there: two or three short sentences in its own personality. */
  story: string;
  /** One true, child-sized fact about the real species, tied to the story where it can be. */
  fact: string;
  /** A time it found something hard and kept practising until it could do it: one or two sentences. */
  tryAgain: string;
  /** The thing it loves most in its home, a small concrete detail a child can picture. */
  loves: string;
}
