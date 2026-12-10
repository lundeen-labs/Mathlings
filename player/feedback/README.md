# Player Feedback UI

Presentational feedback overlays rendered by `ActivityPlayer` for celebration pauses, misconception-specific corrections, and graduated hint ladders.

## Inventory

- `FeedbackBeat.tsx` — Short celebration beat indicator positioned smoothly near the primary control without blocking board pieces.
- `CorrectionPanel.tsx`, `CorrectionPanel.test.tsx` — Displays diagnostic misconception feedback (`Correction`) paired with non-color cues.
- `HintPanel.tsx`, `HintPanel.test.tsx` — Renders graduated hint prompts (`ResolvedHint`) without auto-solving on first miss.

## Progress Log

### 2026-12-10
- Added folder README and UI component inventory for `player/feedback/`.
