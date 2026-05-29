import { useRef } from "react";

export interface ParentAreaProps {
  /** Trigger a JSON snapshot export (write). The shell owns the actual write. */
  onExport: () => void | Promise<void>;
  /** Hand a chosen backup file to the shell to restore from. */
  onRestoreFile: (file: File) => void | Promise<void>;
  /** Leave the parent area. */
  onBack: () => void;
}

const panelStyle: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  alignItems: "stretch",
  gap: 20,
  maxWidth: 480,
  margin: "0 auto",
  padding: 24,
  borderRadius: 16,
  border: "3px solid var(--color-ink, #1f2937)",
  background: "var(--color-bg, #ffffff)",
  color: "var(--color-ink, #1f2937)",
};

const buttonBase: React.CSSProperties = {
  minHeight: 56,
  padding: "12px 24px",
  fontSize: 20,
  fontWeight: 700,
  borderRadius: 12,
  border: "3px solid var(--color-ink, #1f2937)",
  cursor: "pointer",
};

const primaryStyle: React.CSSProperties = {
  ...buttonBase,
  background: "var(--color-correct, #0072B2)",
  color: "var(--color-bg, #ffffff)",
};

const secondaryStyle: React.CSSProperties = {
  ...buttonBase,
  background: "var(--color-bg, #ffffff)",
  color: "var(--color-ink, #1f2937)",
};

/**
 * Parent area (spec §210/§211). Because Mathlings has no accounts, a versioned JSON
 * snapshot is the only backup path — and on iOS Safari local storage can be evicted
 * after ~7 days idle, so the copy gently nudges periodic backup. This view only fires
 * callbacks: the actual snapshot read/write lives in `persistence/transfer.ts` and is
 * wired by the shell. No PII is ever involved — the snapshot is anonymous progress data.
 */
export default function ParentArea({ onExport, onRestoreFile, onBack }: ParentAreaProps) {
  const restoreRef = useRef<HTMLInputElement>(null);

  return (
    <div data-testid="parent-area" style={panelStyle}>
      <h2 style={{ margin: 0, fontSize: 24, fontWeight: 800, textAlign: "center" }}>
        Grown-up area
      </h2>

      <p style={{ margin: 0, fontSize: 16, lineHeight: 1.5 }}>
        No accounts — this file is your backup. Back it up now and then so you don&apos;t lose your
        Mathlings.
      </p>

      <button type="button" data-testid="export-btn" onClick={() => onExport()} style={primaryStyle}>
        Export progress
      </button>

      <label style={{ display: "flex", flexDirection: "column", gap: 8, fontSize: 16, fontWeight: 700 }}>
        Restore from a backup file
        <input
          ref={restoreRef}
          data-testid="restore-input"
          type="file"
          accept=".json,application/json"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onRestoreFile(file);
            // Allow re-selecting the same file later (change won't fire otherwise).
            if (restoreRef.current) restoreRef.current.value = "";
          }}
          style={{ fontSize: 16 }}
        />
      </label>

      <button type="button" data-testid="parent-back" onClick={onBack} style={secondaryStyle}>
        Back
      </button>
    </div>
  );
}
