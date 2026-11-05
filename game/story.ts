/**
 * Story framing: every activity is a small favour the region's jungle guide asks for, not a
 * worksheet question ("Ooh, bananas! Put 7 bananas in my basket!" rather than "Put 7 dots on the
 * ten-frame"). Narrative framing is the cheapest engagement lever the research found (Moose Math,
 * Endless Numbers): the math is unchanged, the child is now *helping someone*.
 *
 * Each ask is written in its guide's voice profile from Tyler's BrainBuddies spec:
 *   Beaker the Monkey (Banana Grove)   "high-pitched, excited, rapid speech"   Ooh! ... Wow!
 *   Rhythm the Frog (Lily Pond)        "cheerful, rhythmic, musical quality"   Plip, plop! ... Hop, hop, hooray!
 *   Atlas the Gorilla (Tower Cliffs)   "deep, supportive, protective tone"     Let's ... together. ... Steady work!
 *   Pixel the Chameleon (Seesaw River) "clever, adaptable, helpful tone"       A puzzle for us! ... Nice thinking!
 * The copy is chosen by activity type (and, for the ten-frame, by size: teen numbers live in Tower
 * Cliffs), the same rule the content's skill tags follow, so the Godot build can mirror it.
 *
 * Also owns the PROCESS praise for the celebration beat. It describes what the child did ("You
 * put in 7 bananas, one at a time!"), never who they are ("you're so smart"); Mueller & Dweck:
 * ability praise lowers persistence after failure. The guide's opener on a first try names the
 * work ("Steady work!", "Nice thinking!"), never the child.
 *
 * Pure functions of the activity, so the copy is unit-tested and always agrees with the numbers
 * being graded.
 *
 * CPA tier: the ask and the praise follow what is on screen. The concrete tier keeps the story
 * pieces (bananas, coconuts, nuts, bamboo, Rhythm, river stones); the pictorial tier names the
 * plain marks ("Put 7 dots in the ten-frame"); the abstract tier asks for the number in the box and
 * praises with the finished sentence ("6 + 4 = 10").
 *
 * Each family's copy lives in `stories/<family>.ts` (`<family>Story(activity, level)` and
 * `<family>Praise(activity, lead, level)`), so a family package edits only its own file; this module
 * dispatches on type and keeps what every family shares: the piece skins, the first-try cheer and
 * the screen-reader names.
 */

import type { Activity, CpaLevel } from "../core/types";
import type { Entity } from "../interaction/scene";
import type { SceneTier } from "../scenes/tier";
import { type JungleRegionId, numberLineTheme, regionByType } from "./guides";
import { tenFramePraise, tenFrameStory } from "./stories/tenFrame";
import { makeTenPraise, makeTenStory } from "./stories/makeTen";
import { numberLinePraise, numberLineStory } from "./stories/numberLine";
import { baseTenPraise, baseTenStory } from "./stories/baseTen";
import { balancePraise, balanceStory } from "./stories/balance";
import { comparePraise, compareStory } from "./stories/compare";
import { factPraise, factStory } from "./stories/fact";

/**
 * How a scene entity kind is skinned for a given activity. The first eleven are the concrete story
 * pieces from the spec's jungle props (the firefly and the little frog are the counters of Firefly
 * Count and Hop On the Log, the cane is Bamboo Bundler's loose stick); `dot`, `stick`, `square` and
 * `pin` are the pictorial marks that stand for them (a banana, coconut, stone, firefly or frog is a
 * dot, a bamboo ten is a stick, a nut or cane one is a small square, Rhythm is a plain marker pin).
 *
 * Wave 1b's pieces (contract wave-1b.md §3.1 F5): the bird is Nest Story's counter; the feather, leaf,
 * mango and pineapple are Which Is Heavier?'s named objects (with the coconut, nut, stone and banana,
 * which already exist), and the basket, sack and box its closed containers. A scene names an object
 * piece's skin itself (`Entity.data.skin`, read by {@link skinOf}), because one board holds two
 * different things.
 */
export type PieceSkin =
  | "banana"
  | "coconut"
  | "nut"
  | "bamboo"
  | "frog"
  | "beaker"
  | "monkey"
  | "stone"
  | "firefly"
  | "froglet"
  | "cane"
  | "bird"
  | "feather"
  | "leaf"
  | "mango"
  | "pineapple"
  | "basket"
  | "sack"
  | "box"
  | "dot"
  | "stick"
  | "square"
  | "pin"
  | "plain";

export interface Story {
  /** What the guide says: the instruction, in the guide's voice. */
  ask: string;
  /** A short emoji cue for screens that show a glyph beside the ask (decorative; the words carry the meaning). */
  icon: string;
  /** The drawn prop shown beside the ask (decorative, aria-hidden). */
  prop: PieceSkin;
  /** The noun for the pieces the child moves ("bananas"), for captions. */
  pieces: string;
}

/** The guide's opener on a first-try success: it names the work, never the child. */
export const FIRST_TRY_CHEER: Record<JungleRegionId, string> = {
  number_meadow: "Wow!",
  fact_forest: "Hop, hop, hooray!",
  place_valley: "Steady work!",
  balance_bay: "Nice thinking!",
  jaguar_rocks: "You looked closely!", // Sage, whose sharp eyes see the spots
  hammock_hollow: "You took your time!", // Zen, who does everything slowly and carefully
};

/** What leads the praise: the guide's cheer on a first try, the persistence after misses. */
function praiseLead(activity: Activity, firstTry: boolean): string {
  return firstTry ? `${FIRST_TRY_CHEER[regionByType(activity)]} ` : "You kept trying! ";
}

/**
 * The guide's ask for an activity at the CPA level it is shown at (default concrete). Fact recall
 * and compare have one presentation, so their copy ignores it.
 */
export function storyFor(activity: Activity, level: CpaLevel = "concrete"): Story {
  switch (activity.type) {
    case "ten_frame_build":
      return tenFrameStory(activity, level);
    case "make_ten":
      return makeTenStory(activity, level);
    case "number_line_jump":
      return numberLineStory(activity, level);
    case "base_ten_compose":
      return baseTenStory(activity, level);
    case "balance_equation":
      return balanceStory(activity, level);
    case "compare_quantity":
      return compareStory(activity, level);
    case "fact_recall":
      return factStory(activity, level);
    default: {
      const _exhaustive: never = activity;
      return _exhaustive;
    }
  }
}

/**
 * The concrete counter skin, from the catalogue's skin column (`docs/curriculum/architecture.md` §4):
 * bananas in Banana Grove, nuts in the teen crates, coconuts on the raft (Make Ten and Coconut Spill),
 * fireflies to count in Firefly Count, little frogs on the log in Hop On the Log, Hop Off the Log and
 * Pond Reflection, birds in Nest Story, and bananas for One More Banana and Under the Leaf, whatever
 * their size. A kind's rule comes before the size rule, so a One More Banana basket past ten stays
 * bananas.
 */
function counterSkin(activity: Activity): PieceSkin {
  if (activity.type === "make_ten") return activity.variant === "hidden" ? "banana" : "coconut";
  if (activity.type !== "ten_frame_build") return "banana";
  if (activity.variant === "scatter") return "firefly";
  if (activity.variant === "join" || activity.variant === "separate" || activity.variant === "double") return "froglet";
  if (activity.variant === "story") return "bird";
  if (activity.variant === "fill_to") return "banana";
  if (activity.target > 10) return "nut";
  if (activity.layout === "chain") return "monkey";
  return "banana";
}

/** The concrete one: a nut, except Bamboo Bundler's loose bamboo sticks, which tie into the ten. */
function unitSkin(activity: Activity): PieceSkin {
  return activity.type === "base_ten_compose" && activity.variant === "bundle" ? "cane" : "nut";
}

/**
 * The skin a scene entity kind wears for this activity's story at a tier. The pictorial tier swaps
 * every story piece for its plain mark; the pieces' moves and the answer are unchanged.
 */
export function skinFor(activity: Activity, kind: string, tier: SceneTier = "concrete"): PieceSkin {
  if (tier === "pictorial") {
    if (kind === "counter" || kind === "weight") return "dot";
    if (kind === "unit") return "square";
    if (kind === "rod") return "stick";
    if (kind === "marker") return "pin";
    return "plain";
  }
  if (kind === "counter") return counterSkin(activity);
  if (kind === "unit") return unitSkin(activity);
  if (kind === "rod") return "bamboo";
  if (kind === "marker") return numberLineTheme(activity) === "pond" ? "frog" : "beaker";
  if (kind === "weight") return "stone";
  return "plain";
}

/**
 * The skin one piece wears: the skin its scene names for it (`entity.data.skin`, for a board whose
 * pieces of one kind are different things, as Which Is Heavier?'s two objects are), else the kind's
 * skin for the activity ({@link skinFor}). A name that is not a skin is ignored. The scene builds each
 * tier itself, so it names the skin it wants at that tier. Inputs: the activity, the piece (or a piece
 * still drawn on its way out) and the tier. Changes nothing.
 */
export function skinOf(activity: Activity, entity: Pick<Entity, "kind" | "data">, tier: SceneTier = "concrete"): PieceSkin {
  const named = entity.data?.skin;
  return typeof named === "string" && Object.hasOwn(SKIN_NOUN, named) ? (named as PieceSkin) : skinFor(activity, entity.kind, tier);
}

/** What each skin is called when a screen reader names a piece. */
const SKIN_NOUN: Record<PieceSkin, string> = {
  banana: "banana",
  coconut: "coconut",
  nut: "nut",
  bamboo: "bamboo stick of ten",
  frog: "Rhythm the frog",
  beaker: "Beaker the monkey",
  monkey: "little monkey",
  stone: "stone",
  firefly: "firefly",
  froglet: "little frog",
  cane: "bamboo stick",
  bird: "bird",
  feather: "feather",
  leaf: "leaf",
  mango: "mango",
  pineapple: "pineapple",
  basket: "basket",
  sack: "sack",
  box: "box",
  dot: "dot",
  stick: "stick of ten",
  square: "square",
  pin: "marker",
  plain: "piece",
};

/** The generic words the scene builders name pieces with, by entity kind. */
const GENERIC_NOUN: Readonly<Record<string, RegExp>> = {
  counter: /^counter\b/,
  unit: /^one cube\b/,
  rod: /^ten rod\b/,
  marker: /^marker\b/,
  weight: /^weight\b/,
};

/**
 * A piece's accessible name in its story's words: the scene's label with the generic noun swapped
 * for the skin ("counter 3" is "banana 3", "ten rod 1" is "bamboo bundle of ten 1", "marker" is
 * "Rhythm the frog"). Whatever follows the noun (a number, "from a ten") is kept, so every name
 * stays unique. A label without a generic noun is returned unchanged. `ones` is the skin the
 * activity's ones wear (`skinFor(activity, "unit", tier)`), so a ten made by joining ten ones names
 * them: "(ten nuts joined)", or "(ten bamboo sticks joined)" in Bamboo Bundler.
 */
export function pieceLabel(label: string, kind: string, skin: PieceSkin, ones: PieceSkin = "nut"): string {
  const generic = GENERIC_NOUN[kind];
  if (generic === undefined || !generic.test(label)) return label;
  let named = label.replace(generic, SKIN_NOUN[skin]);
  if (skin === "bamboo") named = named.replace("(ten ones joined)", `(ten ${SKIN_NOUN[ones]}s joined)`);
  if (skin === "nut" || skin === "cane") named = named.replace(/from a ten$/, "from a bundle");
  return named;
}

/**
 * Process praise for a correct answer. A first try opens with the guide's cheer, which names the
 * work ("Steady work!"); `firstTry === false` leads with the persistence ("You kept trying!"),
 * because the effort is what gets named. At the abstract tier the praise names the step and shows
 * the finished sentence; at the pictorial tier it names the marks the child drew with. `strategy` is
 * the celebrated grade's (`Grade.strategy`), passed to the families whose kinds name one (the number
 * line: Count On From the Bigger's praise for a slow start names the faster one, contract E14);
 * `audio/lines.ts` lists the praise for every strategy a kind can produce.
 */
export function praiseFor(activity: Activity, firstTry: boolean, level: CpaLevel = "concrete", strategy?: string): string {
  const lead = praiseLead(activity, firstTry);
  switch (activity.type) {
    case "ten_frame_build":
      return tenFramePraise(activity, lead, level);
    case "make_ten":
      return makeTenPraise(activity, lead, level);
    case "number_line_jump":
      return numberLinePraise(activity, lead, level, strategy);
    case "base_ten_compose":
      return baseTenPraise(activity, lead, level);
    case "balance_equation":
      return balancePraise(activity, lead, level);
    case "compare_quantity":
      return comparePraise(activity, lead, level);
    case "fact_recall":
      return factPraise(activity, lead, level);
    default: {
      const _exhaustive: never = activity;
      return _exhaustive;
    }
  }
}
