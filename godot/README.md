# Mathlings — Godot 4.7 build

The K-2 math game rebuilt as a Godot 4.7 game (GDScript, Compatibility renderer, so the
same project exports to Windows, macOS, Linux, Android, iOS and the web). It plays the
same seven activity types, uses the same skill graph and the same BKT mastery model as the
web app in the parent folder.

## Play

```bash
# from this folder
"$LOCALAPPDATA/Microsoft/WinGet/Packages/GodotEngine.GodotEngine_Microsoft.Winget.Source_8wekyb3d8bbwe/Godot_v4.7.2-stable_win64.exe" --path .
```

Or open `project.godot` in the Godot 4.7 editor and press Play. Godot 4.7.2 is installed
with `winget install GodotEngine.GodotEngine`.

## What is in it

| Folder | What |
|---|---|
| `scripts/core/` | `skills.gd` (skill graph, regions, locks), `content.gd` (every item family), `mastery.gd` (BKT + item selection, no-repeat), `endless.gd` (endless levels: per-kind tier tables, Kaernbach staircase, monotone level counter, region-aware picker), `story.gd` (Pip's asks, process praise, answer keys, hints) |
| `scripts/board/` | the play engine: `board.gd` (rules: tap-to-place, drag-to-snap, send home, drawn == counted), `piece.gd`, `slot.gd`, `art.gd`, and one board per activity |
| `scripts/ui/` | `main.gd` (shell + autoplay driver), `world_map.gd`, `region_card.gd`, `activity_screen.gd` (celebration beat, hints, level label + level-up line), `pip.gd` (the companion), `grown_ups.gd` (gated settings), `ui_theme.gd` |
| `test/` | GUT 9.7.1 tests: core logic, every board, the activity flow, map locks, endless levels |
| `tools/verify.sh` | import + all tests + a windowed autoplay of every region with screenshots |

## Endless levels

Once a region's curriculum is mastered, `Game.next_activity` falls through to
`Endless.pick`: the region's activity kinds take turns (least recently served first), each at
`tier_of(ladder rating) + pacing offset`. The rating moves +0.25 on a first-try success and −1
on a miss (Kaernbach staircase → ~80% success). Levels count finished items (5 per level, every
5th a challenge level) and never go down. Ladders and level counts persist in the save
(`version` 2; v1 saves load with fresh ladders). Ratings stop at each kind's last table row, so
a struggle brings the difficulty down within a miss or two. Compare piles are capped at 12
berries here (20 on the web); balance keys are ≤ 10 in both builds.

## Verify

```bash
bash tools/verify.sh            # tests (must pass) + screenshots into builds/shots
```

## Export

`export_presets.cfg` has **Windows Desktop** (`builds/windows/Mathlings.exe`, single file)
and **Web** (`builds/web/`, single-threaded, installable PWA). With the 4.7.2 export
templates installed:

```bash
godot --headless --path . --export-release "Windows Desktop" builds/windows/Mathlings.exe
godot --headless --path . --export-release "Web" builds/web/index.html
```

## Accessibility notes

- Every piece and control is a focusable Control: Tab to a piece, Enter/Space places it in
  the next open spot (or sends it home), arrows move the frog along the number line.
- Screen readers work in the **desktop** builds through Godot's AccessKit support. Godot's
  web export has no screen-reader support yet, so the browser version of Mathlings for
  screen-reader users remains the web app in the parent folder.
- Reduce motion and calm mode are in Grown-ups; the OS "reduce motion" setting is also
  honoured (Windows/macOS, and `prefers-reduced-motion` on the web).
- Saves stay on the device (`user://mathlings_save.json`); no accounts, no network.
