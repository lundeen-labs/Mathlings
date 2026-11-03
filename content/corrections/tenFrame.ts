import type { Correction } from "../misconceptions";

/** Corrections for the tags the ten_frame_build diagnoser can emit. */
export const TEN_FRAME_CORRECTIONS: Record<string, Correction> = {
  "tenframe.off-by-one": {
    tag: "tenframe.off-by-one",
    speech: "So close! Let's count them one more time, together.",
    caption: "So close — let's count them again.",
    icon: "🔢",
    cpaHint: "stay",
  },
  "tenframe.frame-confusion": {
    tag: "tenframe.frame-confusion",
    speech: "Check how many tens you filled. Ten full spaces make one ten.",
    caption: "Count the full tens — ten spaces make one ten.",
    icon: "🔟",
    cpaHint: "drop-to-concrete",
  },
};
