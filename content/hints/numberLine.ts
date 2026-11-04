import type { ActivityOf, HintStep } from "../../core/types";
import { counted, rung, type ResolvedHint } from "./shared";

/** The number-line family's four-rung ladder. */
export function numberLineHints(activity: ActivityOf<"number_line_jump">): Record<HintStep, ResolvedHint> {
  switch (activity.variant) {
    case "count_on_from":
      return countOnFrom(activity.start, activity.target);
    case "decades":
      return decades(activity.start, activity.target, activity.interval ?? 10);
    case "count_back":
      return countBack(activity.start, activity.target);
    default:
      return numberLineJump(activity.start, activity.target, activity.step ?? 1);
  }
}

/** The numbers said while counting from `from` to `to`, `by` at a time, `from` itself left out. */
function counting(from: number, to: number, by: number): number[] {
  const out: number[] = [];
  const dir = to >= from ? by : -by;
  for (let n = from + dir; dir > 0 ? n <= to : n >= to; n += dir) out.push(n);
  return out;
}

/**
 * Start Here: the ask gives the start and the hops, the landing is the answer. The rungs say to begin
 * on the start, never on 1, and say the landing only on the worked rung.
 */
function countOnFrom(start: number, target: number): Record<HintStep, ResolvedHint> {
  const hops = target - start;
  const said = counting(start, target, 1);
  return {
    nudge: rung(
      "nudge",
      `We start at ${start}, not at 1. Count on from there.`,
      `Start at ${start}, not at 1.`
    ),
    strategy: rung(
      "strategy",
      `Say ${start}. Then count on, one hop for each number.`,
      `Say ${start}, then count on one hop at a time.`
    ),
    narrowed: rung(
      "narrowed",
      `Count on ${counted(hops, "hop", "hops")} from ${start}. Follow the glowing spots.`,
      `Count on ${counted(hops, "hop", "hops")} from ${start}.`,
      { highlight: { kind: "pulse-ticks", from: start, to: target } }
    ),
    worked: rung(
      "worked",
      `Watch: I start at ${start} and count on. ${said.join(", ")}. I land on ${target}. Now you try.`,
      `${start}, then ${said.join(", ")}. Now you try!`,
      {
        workedExample: {
          steps: [`Put your finger on ${start}.`, `Count on ${counted(hops, "hop", "hops")}: ${said.join(", ")}.`, `You land on ${target}.`, "Now you try."],
        },
      }
    ),
  };
}

/** How many hops to make from the start, ten each: "Hop 3 times from 20, ten each hop." ("Hop once ... ten more" for one). */
function hopsFrom(tens: number, start: number): string {
  return tens === 1 ? `Hop once from ${start}, ten more.` : `Hop ${tens} times from ${start}, ten each hop.`;
}

/** Vine Climb by Tens: one hop is one ten. The landing is the answer, said only on the worked rung. */
function decades(start: number, target: number, interval: number): Record<HintStep, ResolvedHint> {
  const tens = (target - start) / interval;
  const said = counting(start, target, interval);
  return {
    nudge: rung(
      "nudge",
      `Each hop is ten more. We start at ${start}.`,
      `Each hop is ten more. Start at ${start}.`
    ),
    strategy: rung(
      "strategy",
      "Count by tens as you hop. Say a ten for each hop.",
      "Count by tens, one ten for each hop."
    ),
    narrowed: rung(
      "narrowed",
      `${hopsFrom(tens, start)} Follow the glowing spots.`,
      hopsFrom(tens, start),
      { highlight: { kind: "pulse-ticks", from: start, to: target } }
    ),
    worked: rung(
      "worked",
      `Watch: I start at ${start} and count by tens. ${said.join(", ")}. I land on ${target}. Now you try.`,
      `${start}, then ${said.join(", ")}. Now you try!`,
      {
        workedExample: {
          steps: [`Put your finger on ${start}.`, `Count by tens: ${said.join(", ")}.`, `You land on ${target}.`, "Now you try."],
        },
      }
    ),
  };
}

/** Coconut Countdown: counting back from past ten. The landing is said only on the worked rung. */
function countBack(start: number, target: number): Record<HintStep, ResolvedHint> {
  const hops = start - target;
  const said = counting(start, target, 1);
  return {
    nudge: rung(
      "nudge",
      `We start at ${start}. Count back to find where we land.`,
      `Start at ${start} and count back.`
    ),
    strategy: rung(
      "strategy",
      `Say ${start}. Then count back, one hop for each number.`,
      `Say ${start}, then count back one hop at a time.`
    ),
    narrowed: rung(
      "narrowed",
      `Count back ${counted(hops, "hop", "hops")} from ${start}. Follow the glowing spots.`,
      `Count back ${counted(hops, "hop", "hops")} from ${start}.`,
      { highlight: { kind: "pulse-ticks", from: target, to: start } }
    ),
    worked: rung(
      "worked",
      `Watch: I start at ${start} and count back. ${said.join(", ")}. I land on ${target}. Now you try.`,
      `${start}, then ${said.join(", ")}. Now you try!`,
      {
        workedExample: {
          steps: [`Put your finger on ${start}.`, `Count back ${counted(hops, "hop", "hops")}: ${said.join(", ")}.`, `You land on ${target}.`, "Now you try."],
        },
      }
    ),
  };
}

function numberLineJump(start: number, target: number, step: number): Record<HintStep, ResolvedHint> {
  const forward = target >= start;
  const dir = forward ? "on" : "back";
  const distance = Math.abs(target - start);
  const jumps = step > 0 ? Math.round(distance / step) : distance;
  return {
    nudge: rung(
      "nudge",
      `We start at ${start}. Hop to the right spot on the number line.`,
      `Start at ${start}. Hop to the target.`
    ),
    strategy: rung(
      "strategy",
      `Start at ${start} and count ${dir}, one hop at a time.`,
      `Start at ${start} and count ${dir}, one hop at a time.`
    ),
    narrowed: rung(
      "narrowed",
      `Hop from ${start} toward ${target}. The glowing spots show the path.`,
      `Hop ${dir} from ${start} to ${target} — follow the glowing spots.`,
      {
        highlight: {
          kind: "pulse-ticks",
          from: Math.min(start, target),
          to: Math.max(start, target),
        },
      }
    ),
    worked: rung(
      "worked",
      `Watch: I start at ${start} and count ${dir} until I land on ${target}. Now you try.`,
      `Counted ${dir} from ${start} and landed on ${target}. Now you try!`,
      {
        workedExample: {
          steps: [
            `Put your finger on ${start}.`,
            `Count ${dir}: ${forward ? start + step : start - step}${step > 1 ? ` (a jump of ${step})` : ""}.`,
            `Keep going, ${jumps} hop${jumps === 1 ? "" : "s"} in all.`,
            `You land on ${target}.`,
            "Now you try.",
          ],
        },
      }
    ),
  };
}
