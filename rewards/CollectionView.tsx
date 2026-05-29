import { MATHLINGS, type Mathling } from "./catalog";

/**
 * Presentational view of the Mathlings collection — the single persistent reward
 * (spec §12). Owned creatures are revealed (name + concept, plus a "guardian"
 * badge for gateway anchors); unearned ones show as a locked silhouette with the
 * concept hint, so the child can see what's still out there to discover. No
 * count-down, no pressure: locked is framed as "to discover", not "missing".
 *
 * The shell owns all state and navigation; this component only renders props.
 */
export interface CollectionViewProps {
  /** Ids of the Mathlings the child has collected. */
  owned: ReadonlySet<string>;
  /** Return to the previous surface (shell-owned navigation). */
  onBack: () => void;
}

function MathlingCard({ mathling, isOwned }: { mathling: Mathling; isOwned: boolean }) {
  // Color is never the only cue: state carries an icon + text + aria-label too.
  const label = isOwned
    ? `${mathling.name}${mathling.gateway ? ", guardian" : ""}. ${mathling.concept}.`
    : `Locked Mathling — discover it by learning ${mathling.concept}.`;

  return (
    <li
      data-testid={`mathling-${mathling.id}`}
      data-owned={isOwned}
      aria-label={label}
      style={{
        listStyle: "none",
        minWidth: 140,
        minHeight: 140,
        padding: 16,
        borderRadius: 16,
        border: `3px solid ${isOwned ? "var(--color-correct, #16a34a)" : "#9ca3af"}`,
        background: isOwned ? "#f0fdf4" : "#f3f4f6",
        color: "var(--color-ink, #1f2937)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        textAlign: "center",
      }}
    >
      <span aria-hidden="true" style={{ fontSize: 48, lineHeight: 1, opacity: isOwned ? 1 : 0.4 }}>
        {isOwned ? (mathling.gateway ? "👑" : "🐾") : "❓"}
      </span>
      {isOwned ? (
        <>
          <strong style={{ fontSize: 18 }}>{mathling.name}</strong>
          {mathling.gateway && (
            <span
              style={{
                fontSize: 12,
                fontWeight: 700,
                padding: "2px 8px",
                borderRadius: 999,
                background: "#fef3c7",
                color: "#92400e",
              }}
            >
              Guardian
            </span>
          )}
          <span style={{ fontSize: 14 }}>{mathling.concept}</span>
        </>
      ) : (
        <>
          <strong style={{ fontSize: 16, color: "#6b7280" }}>Locked</strong>
          <span style={{ fontSize: 14, color: "#6b7280" }}>{mathling.concept}</span>
        </>
      )}
    </li>
  );
}

export default function CollectionView({ owned, onBack }: CollectionViewProps) {
  return (
    <section
      data-testid="collection"
      aria-label="Mathlings collection"
      style={{ padding: 24, color: "var(--color-ink, #1f2937)" }}
    >
      <header
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 16,
          marginBottom: 24,
        }}
      >
        <button
          type="button"
          data-testid="collection-back"
          onClick={onBack}
          style={{
            minWidth: 88,
            minHeight: 44,
            padding: "8px 20px",
            borderRadius: 999,
            border: "2px solid var(--color-ink, #1f2937)",
            background: "var(--color-bg, #ffffff)",
            color: "var(--color-ink, #1f2937)",
            fontSize: 16,
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          Back
        </button>
        <h1 data-testid="collection-count" style={{ fontSize: 22, fontWeight: 800, margin: 0 }}>
          {owned.size} of {MATHLINGS.length} collected
        </h1>
      </header>

      <ul
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))",
          gap: 16,
          margin: 0,
          padding: 0,
        }}
      >
        {MATHLINGS.map((m) => (
          <MathlingCard key={m.id} mathling={m} isOwned={owned.has(m.id)} />
        ))}
      </ul>
    </section>
  );
}
