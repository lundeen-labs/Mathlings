# settings/

App-level preferences and their persistence.

## Files

| File | Responsibility |
|---|---|
| `settings.ts` | `Settings` model + `DEFAULT_SETTINGS`, Zod `settingsSchema`, and `loadSettings`/`saveSettings` against the `settings` object store (key `appSettings`). |
| `SettingsView.tsx` | Presentational panel: three `role="switch"` toggles + a Done button. Owns no state/persistence; the shell passes `settings` and handles `onChange`/`onBack`. |
| `recentAreas.ts` | The last places played, for Newton's pick (`world/pick.ts`): at most `RECENT_AREAS_MAX` (2, the pick's variety window) region ids, newest first, under their own settings-store key `recentAreas`. `withRecentArea(list, id)` puts a place first without repeats; `loadRecentAreas`/`saveRecentAreas` read and write it, Zod-validated (`recentAreasSchema`): a missing, old or damaged record reads as `[]`. The shell writes it in `startRegion`. It holds region ids only, nothing about the child. |

## Model

```ts
interface Settings { calmMode: boolean; reducedMotion: boolean; audio: boolean }
```

- **`calmMode`** / **`reducedMotion`** are app-level overrides layered on top of the OS
  `prefers-reduced-motion` signal — when either is on, the app suppresses non-essential
  animation regardless of the OS setting.
- **`audio`** gates narration and sound effects.
- There is no unlock setting: every area is open, always. A record saved while `bypassLocks` existed
  (before 2026-11-03) still loads; the schema drops the old key.

`loadSettings` validates the persisted record with `safeParse`; missing or invalid data falls
back to `DEFAULT_SETTINGS`, and a partial/legacy record has its individually-valid boolean
fields merged over the defaults (so a one-field-bad record never wipes the others).

## Contract

The view is pure (see `docs/superpowers/plans/2026-05-29-m4-view-contracts.md`): it renders from
props and reports interactions via callbacks. DOM hooks the shell + tests depend on:

- container `data-testid="settings"`
- `data-testid="toggle-calm" | "toggle-reduced-motion" | "toggle-audio"`, each `role="switch"`
  with `aria-checked` mirroring the field
- `data-testid="settings-back"` (accessible name matches `/back|done/i`) → `onBack`

Each toggle calls `onChange` with the **full next `Settings`** object (one field flipped).

## Depends on

`persistence/db` (DB type + `getSetting`/`putSetting`), `zod`. No coupling to mastery or content.
