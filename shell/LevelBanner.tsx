import type { LadderState } from "../mastery/ladder";
import { StarIcon } from "../game/environment/ui";

export interface LevelBannerProps {
  ladder: LadderState;
}

/**
 * Compact, non-scrolling endless level indicator floated in the open sky strip
 * between the top-left Map button and top-right Sound button. Shows a strictly
 * monotone Level badge, step progress pips (filled vs dashed outline), and a
 * gentle challenge cue on every Nth level — zero timers, zero streak pressure.
 */
export function LevelBanner({ ladder }: LevelBannerProps) {
  return (
    <output
      data-testid="level-banner"
      aria-label={`Endless Level ${ladder.level}, step ${ladder.solvedInLevel} of ${ladder.roundSize}`}
      className="pointer-events-none absolute top-2 left-1/2 z-20 inline-flex max-w-[calc(100%-10.5rem)] -translate-x-1/2 items-center gap-1.5 overflow-hidden whitespace-nowrap rounded-full border-[3px] border-jg-ink bg-[#FFF9E6]/95 px-2.5 py-1 text-xs font-black text-jg-ink shadow-[0_3px_0_var(--color-jg-ink)] min-[420px]:gap-2.5 min-[420px]:px-3.5 min-[420px]:text-sm short:top-1 short:px-2.5 short:py-0.5 short:text-xs"
    >
      <StarIcon size={18} />
      <span>Level {ladder.level}</span>
      {ladder.isChallengeLevel && (
        <span className="rounded-full border-2 border-jg-ink bg-jg-lemon px-1.5 py-0.5 text-[10px] leading-none min-[420px]:px-2 min-[420px]:text-[11px]">
          Challenge
        </span>
      )}
      <span aria-hidden="true" className="inline-flex items-center gap-1">
        {Array.from({ length: ladder.roundSize }, (_, i) => {
          const filled = i < ladder.solvedInLevel;
          return (
            <span
              key={i}
              data-pip={filled ? "filled" : "empty"}
              className={
                filled
                  ? "inline-block h-2.5 w-2.5 rounded-full border-2 border-jg-ink bg-jg-golden"
                  : "inline-block h-2.5 w-2.5 rounded-full border-2 border-dashed border-jg-ink/70 bg-white"
              }
            />
          );
        })}
      </span>
    </output>
  );
}
