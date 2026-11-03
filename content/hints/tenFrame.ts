import type { ActivityOf, HintStep } from "../../core/types";
import { counted, range, rung, type ResolvedHint } from "./shared";

/** The ten-frame family's four-rung ladder. */
export function tenFrameHints(activity: ActivityOf<"ten_frame_build">): Record<HintStep, ResolvedHint> {
  return tenFrameBuild(activity.target);
}

function tenFrameBuild(target: number): Record<HintStep, ResolvedHint> {
  return {
    nudge: rung(
      "nudge",
      "Let's fill the spaces. Look at how many you need.",
      "Look at the spaces and the number you need."
    ),
    strategy: rung(
      "strategy",
      "Put one in each space, filling from the top-left in order.",
      "One in each space, left to right, top row first."
    ),
    narrowed: rung(
      "narrowed",
      `You need ${target}. Fill ${counted(target, "space", "spaces")}.`,
      `Fill ${counted(target, "space", "spaces")} — the glowing ones show where.`,
      { highlight: { kind: "pulse-cells", cells: range(0, target) } }
    ),
    worked: rung(
      "worked",
      `Watch: I put one in each space and count one, two, all the way to ${target}. Now you try.`,
      `Filled ${counted(target, "space", "spaces")}, counting each one. Now you try!`,
      {
        workedExample: {
          steps: [
            "Start at the top-left space.",
            `Put one in and count: "one".`,
            `Keep putting them in and counting until you reach ${target}.`,
            `That makes ${target} in all.`,
            "Now you try.",
          ],
        },
      }
    ),
  };
}
