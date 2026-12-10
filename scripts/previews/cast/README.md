# Cast gallery

`npx tsx scripts/previews/cast/build.ts` writes `docs/previews/cast-gallery.html`: every animal of the 14 lands with its name, species, place, topic and background story (`game/characters/backstories/`), and a land check across the four places an animal's land is written (`story/lands.ts`, `game/characters/roster.ts`, `game/characters/land-cast.json`, the story's `home`).

## Inventory

- `build.ts` — Generates the standalone cast gallery HTML (`docs/previews/cast-gallery.html`) and checks 4-source land agreement.
- `template.html` — Gallery HTML shell template.

- Pictures: an animal in `DRAWN` shows its painted app frame (`public/sprites/<id>/idle_01.webp`); any other shows its packed animal draft (`art/animals/<id>/stand_01.webp`), marked as a draft.
- Measured 2026-12-09: 67 animals, 67 agree (`1.1 MB` output).
- The same land check runs as a test: `game/characters/backstories/backstories.test.ts` ("every animal is mapped to its own land").

## Tried, Superseded & Do-Not-Duplicate

- **Parsing Blender `specs.py` Directly (Superseded 2026-12-09)**: Replaced regex extraction from retired `scripts/blender/animals/specs.py` with `JSON.parse` on `game/characters/land-cast.json`.

## Progress Log

### 2026-12-09
- Rewired `build.ts` to read `game/characters/land-cast.json` and verified `[cast] 67 animals, 67 agree`.
