import type { SessionProgress } from "./session";

export interface LevelBannerProps {
  progress: SessionProgress;
  /** The level just reached, for the one-line level-up announcement (or null). */
  levelUp: number | null;
}

/**
 * The level header above the board: "Level N", a 5-step progress track toward
 * the next level, and a calm level-up line when a level is finished. Levels never
 * go down (the counter is monotone; only hidden difficulty adapts), so this is
 * pure forward progress — no score, no timer, no streak.
 *
 * The track is a real `progressbar` with a text equivalent ("2 of 5"); state is
 * carried by text + fill, never colour alone. No motion.
 */
export default function LevelBanner({ progress, levelUp }: LevelBannerProps) {
  const { level, inLevel, roundSize, challenge } = progress;
  return (
    <section
      data-testid="level-banner"
      aria-label={`Level ${level}`}
      style={{ display: "flex", flexDirection: "column", gap: 8, margin: "12px 0" }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
        <h2 data-testid="level-number" style={{ margin: 0, fontSize: 28, fontWeight: 800 }}>
          Level {level}
        </h2>
        {challenge && (
          <span data-testid="level-challenge" style={{ fontSize: 20, fontWeight: 700, color: "#8a5a00" }}>
            <span aria-hidden="true">⭐ </span>Challenge level
          </span>
        )}
        <div
          role="progressbar"
          aria-label={`Level ${level} progress`}
          aria-valuemin={0}
          aria-valuemax={roundSize}
          aria-valuenow={inLevel}
          aria-valuetext={`${inLevel} of ${roundSize} done`}
          data-testid="level-track"
          style={{ display: "flex", gap: 6 }}
        >
          {Array.from({ length: roundSize }, (_, i) => (
            <span
              key={i}
              aria-hidden="true"
              style={{
                width: 28,
                height: 14,
                borderRadius: 7,
                border: "2px solid var(--color-ink, #1f2937)",
                background: i < inLevel ? "var(--color-correct, #0072B2)" : "transparent",
              }}
            />
          ))}
        </div>
        <span style={{ fontSize: 18 }}>
          {inLevel} of {roundSize}
        </span>
      </div>
      {levelUp !== null && (
        <p role="status" data-testid="level-up" style={{ margin: 0, fontSize: 22, fontWeight: 700, color: "#8a5a00" }}>
          <span aria-hidden="true">🌟 </span>Level {levelUp}! You finished level {levelUp - 1}.
        </p>
      )}
    </section>
  );
}
