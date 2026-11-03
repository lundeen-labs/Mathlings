import type { Activity, HintStep, HintHighlight } from "../core/types";
import type { ResolvedHint } from "./hints/shared";
import { tenFrameHints } from "./hints/tenFrame";
import { makeTenHints } from "./hints/makeTen";
import { numberLineHints } from "./hints/numberLine";
import { baseTenHints } from "./hints/baseTen";
import { compareHints } from "./hints/compare";
import { factHints } from "./hints/fact";
import { balanceHints } from "./hints/balance";

// `HintHighlight` is canonical in core/types; re-exported here for the existing
// `ResolvedHint` consumers that import it from this module.
export type { HintHighlight };
// `ResolvedHint` lives with the shared rung helpers in `hints/shared.ts`; callers import it from here.
export type { ResolvedHint };

/**
 * Graduated hint generation (design spec §8). Every activity yields a full
 * four-rung ladder computed *purely* from its type + numeric params — no random,
 * no state. The lifecycle (`player/lifecycle.ts` -> `ladderStep`) decides WHICH
 * rung a child is on (mapped from miss count, worked only at >= the threshold);
 * this module decides what each rung SAYS for a given item.
 *
 * Ladder contract (spec §8 — "never auto-solve the first miss"):
 *  - nudge:    re-voice the goal + encourage + point at the model. NO answer leak.
 *  - strategy: NAME the strategy, not the answer.
 *  - narrowed: a partial scaffold; may carry a `highlight`. Still not the literal
 *              final commit (unless trivially forced by the item).
 *  - worked:   a fully worked example (`workedExample.steps`) ending in "Now you
 *              try". The ONLY rung allowed to reveal the answer; the lifecycle
 *              gates it behind `WORKED_EXAMPLE_THRESHOLD` so a child always sees
 *              three lighter scaffolds first.
 *
 * Pre-reader requirement: every rung has non-empty `speech` (spoken) AND
 * `caption` (on-screen). `icon` is a glyph paired with text (color+icon, never
 * color alone — spec §11).
 *
 * The copy for each activity family lives in `hints/<family>.ts`; this module only dispatches.
 */

/*
 * Board words. The same ladder is shown over the story board (bananas in a basket, nuts in crates,
 * coconuts on a raft, Rhythm on lily pads, bamboo sticks and nuts, river stones on a seesaw, banana
 * bunches) and over the pictorial board (dots, a marker, sticks and squares, a balance drawing), so
 * every rung uses words true of both: "spaces" for the ten-frame cells, "hop" for the number line,
 * "long sticks" and "singles" for tens and ones, "both sides" for the seesaw. Compare is only ever
 * played with the two banana bunches, so its rungs name "bunch A" and "bunch B" as the board does.
 */

/**
 * Build the four-rung ladder for an activity. Each family's module returns the
 * full record; `hintsFor` dispatches on `activity.type` (total over the union —
 * a new variant forces a case here).
 */
export function hintsFor(activity: Activity): Record<HintStep, ResolvedHint> {
  switch (activity.type) {
    case "ten_frame_build":
      return tenFrameHints(activity);
    case "make_ten":
      return makeTenHints(activity);
    case "number_line_jump":
      return numberLineHints(activity);
    case "base_ten_compose":
      return baseTenHints(activity);
    case "compare_quantity":
      return compareHints(activity);
    case "fact_recall":
      return factHints(activity);
    case "balance_equation":
      return balanceHints(activity);
    default: {
      const _exhaustive: never = activity;
      return _exhaustive;
    }
  }
}
