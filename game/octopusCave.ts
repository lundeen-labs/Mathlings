/**
 * Octopus Cave's words (Coral Reef, land 2): Inky the Octopus asks the child to swim him along his
 * pearl path to 120, which hangs in strings of ten pearls. Counting on or back is pearl by pearl;
 * ten more or ten less is one whole string down or up. Inky is curious, clever and wiggly, and opens
 * with his sound, "Wiggle, wiggle!" (`story/lands.ts`).
 *
 * The pictorial tier is a plain chart with a plain marker, so its ask names the chart, not Inky's
 * pearls. Praise is process praise: it names what the child did (counted on, went down a string).
 * Pure functions of the activity, kept out of `story.ts` so the reef's other places stay separate.
 */
import type { Activity } from "../core/types";
import type { SceneTier } from "../scenes/tier";
import type { Story } from "./story";
import { placeGuide } from "./guides";

type PearlPath = Extract<Activity, { type: "number_path" }>;

/** Inky's sound, from his place's guide (the same words when the place is not open, as in a test). */
function sound(activity: PearlPath): string {
  return placeGuide(activity)?.sound ?? "Wiggle, wiggle!";
}

/** "1 pearl", "3 pearls". */
function pearls(n: number): string {
  return `${n} ${n === 1 ? "pearl" : "pearls"}`;
}

/** The ask for a pearl-path item at a scene tier (the abstract tier asks for the box like every sentence). */
export function pearlPathStory(activity: PearlPath, tier: SceneTier): Story {
  const { start, target, step } = activity;
  const forward = target > start;
  const distance = Math.abs(target - start);
  if (tier === "pictorial") {
    const ask =
      step === 10
        ? `Find 10 ${forward ? "more" : "less"} than ${start}! Move the marker on the chart.`
        : `Count ${forward ? "on" : "back"} ${distance} from ${start}! Move the marker on the chart.`;
    return { ask, icon: "✏️", prop: "pin", pieces: "numbers" };
  }
  const ask =
    step === 10
      ? `${sound(activity)} I'm on pearl ${start}. Swim me to the pearl that is 10 ${forward ? "more" : "less"}!`
      : `${sound(activity)} I'm on pearl ${start}. Count ${forward ? "on" : "back"} ${pearls(distance)} with me. Where do I stop?`;
  return { ask, icon: "🐙", prop: "inky", pieces: "pearls" };
}

/** Process praise after a correct pearl-path answer, led by `lead` (the cheer or "You kept trying!"). */
export function pearlPathPraise(activity: PearlPath, lead: string, tier: SceneTier): string {
  const { start, target, step } = activity;
  const forward = target > start;
  if (tier === "pictorial") return `${lead}You moved from ${start} to ${target} on the chart!`;
  if (step === 10) return `${lead}${target} is 10 ${forward ? "more" : "less"} than ${start}: one whole string ${forward ? "down" : "up"}!`;
  return `${lead}You counted ${forward ? "on" : "back"} from ${start} to ${target}, pearl by pearl!`;
}
