import type { CSSProperties } from "react";
import type { Settings } from "./settings";

export interface SettingsViewProps {
  settings: Settings;
  onChange: (next: Settings) => void;
  onBack: () => void;
  /** Show the Sound toggle. False while the audio feature is switched off. */
  soundAvailable?: boolean;
}

interface ToggleRowProps {
  testid: string;
  label: string;
  description: string;
  on: boolean;
  onToggle: () => void;
}

const rowStyle: CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 16,
  padding: "12px 16px",
  borderRadius: 16,
  border: "2px solid var(--color-ink, #1f2937)",
  background: "var(--color-bg, #ffffff)",
  color: "var(--color-ink, #1f2937)",
};

function ToggleRow({ testid, label, description, on, onToggle }: ToggleRowProps) {
  return (
    <div style={rowStyle}>
      <div style={{ textAlign: "left" }}>
        <div style={{ fontSize: 22, fontWeight: 700 }}>{label}</div>
        <div style={{ fontSize: 15, opacity: 0.8 }}>{description}</div>
      </div>
      <button
        type="button"
        role="switch"
        data-testid={testid}
        aria-checked={on}
        aria-label={label}
        onClick={onToggle}
        style={{
          minWidth: 88,
          minHeight: 44,
          borderRadius: 999,
          border: "2px solid var(--color-ink, #1f2937)",
          background: on ? "var(--color-correct, #16a34a)" : "#e5e7eb",
          color: on ? "#ffffff" : "var(--color-ink, #1f2937)",
          fontSize: 18,
          fontWeight: 700,
          cursor: "pointer",
        }}
      >
        <span aria-hidden="true">{on ? "✓ On" : "Off"}</span>
      </button>
    </div>
  );
}

/**
 * Presentational settings panel. Owns no state and no persistence: every toggle
 * calls `onChange` with the full next `Settings` object, and the parent (shell)
 * persists + re-renders. Three switches (calm mode, reduce motion, sound) plus a
 * Back/Done control.
 */
export default function SettingsView({
  settings,
  onChange,
  onBack,
  soundAvailable = true,
}: SettingsViewProps) {
  return (
    <section
      data-testid="settings"
      aria-label="Settings"
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 16,
        maxWidth: 560,
        margin: "0 auto",
        padding: 16,
        color: "var(--color-ink, #1f2937)",
      }}
    >
      <h1 style={{ fontSize: 28, fontWeight: 800, margin: 0 }}>Settings</h1>

      <ToggleRow
        testid="toggle-calm"
        label="Calm mode"
        description="Softer colors and fewer things on screen."
        on={settings.calmMode}
        onToggle={() => onChange({ ...settings, calmMode: !settings.calmMode })}
      />

      <ToggleRow
        testid="toggle-reduced-motion"
        label="Reduce motion"
        description="Turn off bouncing and sliding animations."
        on={settings.reducedMotion}
        onToggle={() => onChange({ ...settings, reducedMotion: !settings.reducedMotion })}
      />

      {soundAvailable && (
        <ToggleRow
          testid="toggle-audio"
          label="Sound"
          description="Play voices and sound effects."
          on={settings.audio}
          onToggle={() => onChange({ ...settings, audio: !settings.audio })}
        />
      )}

      <ToggleRow
        testid="toggle-bypass-locks"
        label="Unlock all worlds"
        description="Play any math activity immediately, bypassing prerequisites."
        on={settings.bypassLocks}
        onToggle={() => onChange({ ...settings, bypassLocks: !settings.bypassLocks })}
      />

      <button
        type="button"
        data-testid="settings-back"
        onClick={onBack}
        style={{
          alignSelf: "flex-start",
          minHeight: 44,
          padding: "10px 24px",
          borderRadius: 16,
          border: "2px solid var(--color-ink, #1f2937)",
          background: "var(--color-bg, #ffffff)",
          color: "var(--color-ink, #1f2937)",
          fontSize: 20,
          fontWeight: 700,
          cursor: "pointer",
        }}
      >
        Done
      </button>
    </section>
  );
}
