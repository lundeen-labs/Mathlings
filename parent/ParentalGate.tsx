import { useState } from "react";
import { makeGateChallenge, checkGate } from "./gate";

export interface ParentalGateProps {
  /** Called once the adult answers the challenge correctly. */
  onPass: () => void;
  /** Called when the adult backs out of the gate. */
  onCancel: () => void;
}

const panelStyle: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  gap: 16,
  maxWidth: 420,
  margin: "0 auto",
  padding: 24,
  borderRadius: 16,
  border: "3px solid var(--color-ink, #1f2937)",
  background: "var(--color-bg, #ffffff)",
  color: "var(--color-ink, #1f2937)",
  textAlign: "center",
};

const inputStyle: React.CSSProperties = {
  minWidth: 120,
  minHeight: 56,
  padding: "12px 16px",
  fontSize: 28,
  fontWeight: 700,
  textAlign: "center",
  borderRadius: 12,
  border: "3px solid var(--color-ink, #1f2937)",
  background: "var(--color-bg, #ffffff)",
  color: "var(--color-ink, #1f2937)",
};

const buttonBase: React.CSSProperties = {
  minWidth: 96,
  minHeight: 56,
  padding: "12px 24px",
  fontSize: 20,
  fontWeight: 700,
  borderRadius: 12,
  border: "3px solid var(--color-ink, #1f2937)",
  cursor: "pointer",
};

const submitStyle: React.CSSProperties = {
  ...buttonBase,
  background: "var(--color-correct, #0072B2)",
  color: "var(--color-bg, #ffffff)",
};

const cancelStyle: React.CSSProperties = {
  ...buttonBase,
  background: "var(--color-bg, #ffffff)",
  color: "var(--color-ink, #1f2937)",
};

/**
 * Parental gate (spec §203). Shows an "Ask a grown-up" framing and a single-digit
 * multiplication problem; a correct answer calls `onPass`, a wrong one surfaces a
 * gentle retry message (aria-live) and keeps the same challenge so the adult can
 * fix a typo. Cancel calls `onCancel`. The challenge is generated once, lazily,
 * so re-renders never reshuffle the question mid-attempt.
 *
 * This view owns no app state beyond the local challenge + input — navigation,
 * persistence, and what lies behind the gate are all the shell's responsibility.
 */
export default function ParentalGate({ onPass, onCancel }: ParentalGateProps) {
  const [challenge] = useState(() => makeGateChallenge());
  const [input, setInput] = useState("");
  const [showError, setShowError] = useState(false);

  function submit() {
    if (checkGate(challenge, input)) {
      onPass();
    } else {
      setShowError(true);
      setInput("");
    }
  }

  return (
    <div data-testid="parental-gate" style={panelStyle}>
      <p style={{ fontSize: 22, fontWeight: 700, margin: 0 }}>Ask a grown-up</p>
      <p style={{ fontSize: 16, margin: 0 }}>
        This part is for grown-ups. Please solve this to continue.
      </p>
      <p style={{ fontSize: 28, fontWeight: 700, margin: 0 }}>{challenge.question}</p>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}
      >
        <input
          data-testid="gate-input"
          inputMode="numeric"
          aria-label="Answer to the math problem"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          style={inputStyle}
        />

        {showError ? (
          <output
            data-testid="gate-error"
            aria-live="polite"
            style={{ display: "block", margin: 0, fontSize: 16, fontWeight: 700, color: "var(--color-retry, #E69F00)" }}
          >
            Not quite — please try again.
          </output>
        ) : null}

        <div style={{ display: "flex", gap: 16, flexWrap: "wrap", justifyContent: "center" }}>
          <button type="submit" data-testid="gate-submit" style={submitStyle}>
            Submit
          </button>
          <button type="button" data-testid="gate-cancel" onClick={onCancel} style={cancelStyle}>
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
