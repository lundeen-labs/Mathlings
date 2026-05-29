import { REGIONS } from "../rewards/catalog";
import type { SkillId } from "../core/types";
import { isMastered, type BktState } from "../mastery/bkt";
import type { MasteryState } from "../mastery/select";

export interface WorldMapViewProps {
  mastery: MasteryState;
  onStartRegion: (regionId: string) => void;
  onOpenCollection: () => void;
  onOpenSettings: () => void;
}

/** Count region skills the learner has mastered. A skill absent from the
 *  mastery map is treated as not-yet-known (guarded undefined). */
function regionProgress(mastery: MasteryState, skills: SkillId[]): number {
  return skills.reduce((count, skill) => {
    const state: BktState | undefined = mastery[skill];
    return state && isMastered(state) ? count + 1 : count;
  }, 0);
}

const cardBase: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  alignItems: "stretch",
  gap: 12,
  padding: 20,
  minHeight: 120,
  borderRadius: 16,
  border: "3px solid var(--color-ink, #1c1a17)",
  background: "var(--color-bg, #fbf9f4)",
  color: "var(--color-ink, #1c1a17)",
  cursor: "pointer",
  textAlign: "left",
  font: "inherit",
};

const navButtonStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 10,
  minHeight: 56,
  padding: "12px 24px",
  fontSize: 20,
  fontWeight: 700,
  borderRadius: 12,
  border: "3px solid var(--color-ink, #1c1a17)",
  background: "var(--color-bg, #fbf9f4)",
  color: "var(--color-ink, #1c1a17)",
  cursor: "pointer",
};

/** Region emoji marker — a friendly, pre-reader-aware icon per region.
 *  Decorative (aria-hidden); the region name + progress carry the meaning. */
const REGION_ICONS: Record<string, string> = {
  number_meadow: "🌼",
  fact_forest: "🌲",
  place_valley: "🏔️",
  balance_bay: "⚖️",
};

function ProgressBar({ mastered, total }: { mastered: number; total: number }) {
  const pct = total === 0 ? 0 : Math.round((mastered / total) * 100);
  const complete = mastered >= total && total > 0;
  return (
    <div
      role="progressbar"
      aria-valuenow={mastered}
      aria-valuemin={0}
      aria-valuemax={total}
      aria-label={`${mastered} of ${total} mastered`}
      style={{
        position: "relative",
        height: 16,
        borderRadius: 8,
        border: "2px solid var(--color-ink, #1c1a17)",
        background: "#e5e7eb",
        overflow: "hidden",
      }}
    >
      <div
        aria-hidden="true"
        style={{
          width: `${pct}%`,
          height: "100%",
          // Mastery color is paired with the text fraction + the ✓ icon below,
          // so color is never the only cue.
          background: "var(--color-correct, #2e7d32)",
        }}
      />
      {complete ? (
        <span
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 12,
            fontWeight: 700,
            color: "#ffffff",
          }}
        >
          ✓
        </span>
      ) : null}
    </div>
  );
}

/**
 * World map — the app HOME screen. Each region (≈ skill cluster, spec §12) is a
 * large tappable card showing its name, a friendly icon, and "X / Y" mastery
 * progress as both text and a visual bar (color is never the sole cue). Two
 * navigation entries open the Mathlings collection and the grown-ups settings.
 *
 * Presentational only: it receives `mastery` + callbacks and owns no state,
 * persistence, or navigation (the shell wires those).
 */
export default function WorldMapView({
  mastery,
  onStartRegion,
  onOpenCollection,
  onOpenSettings,
}: WorldMapViewProps) {
  return (
    <div
      data-testid="world-map"
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 24,
        padding: 24,
        maxWidth: 720,
        margin: "0 auto",
      }}
    >
      <h1 style={{ fontSize: 32, fontWeight: 800, margin: 0, textAlign: "center" }}>
        Pick a place to play
      </h1>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
          gap: 16,
        }}
      >
        {REGIONS.map((region) => {
          const total = region.skills.length;
          const mastered = regionProgress(mastery, region.skills);
          return (
            <button
              key={region.id}
              type="button"
              data-testid={`region-${region.id}`}
              aria-label={`${region.name}, ${mastered} of ${total} mastered`}
              onClick={() => onStartRegion(region.id)}
              style={cardBase}
            >
              <span style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <span aria-hidden="true" style={{ fontSize: 40, lineHeight: 1 }}>
                  {REGION_ICONS[region.id] ?? "⭐"}
                </span>
                <span style={{ fontSize: 24, fontWeight: 800 }}>{region.name}</span>
              </span>
              <ProgressBar mastered={mastered} total={total} />
              <span style={{ fontSize: 18, fontWeight: 700 }}>
                {mastered} / {total}
              </span>
            </button>
          );
        })}
      </div>

      <nav
        aria-label="More"
        style={{
          display: "flex",
          gap: 16,
          flexWrap: "wrap",
          justifyContent: "center",
        }}
      >
        <button
          type="button"
          data-testid="open-collection"
          aria-label="Collection"
          onClick={onOpenCollection}
          style={navButtonStyle}
        >
          <span aria-hidden="true">🎒</span>
          Collection
        </button>
        <button
          type="button"
          data-testid="open-settings"
          aria-label="Grown-ups"
          onClick={onOpenSettings}
          style={navButtonStyle}
        >
          <span aria-hidden="true">🛠️</span>
          Grown-ups
        </button>
      </nav>
    </div>
  );
}
