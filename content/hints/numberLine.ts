import type { ActivityOf, HintStep } from "../../core/types";
import { rung, type ResolvedHint } from "./shared";

/** The number-line family's four-rung ladder. */
export function numberLineHints(activity: ActivityOf<"number_line_jump">): Record<HintStep, ResolvedHint> {
  return numberLineJump(activity.start, activity.target, activity.step ?? 1);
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
