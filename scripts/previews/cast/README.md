# Cast gallery

`npx tsx scripts/previews/cast/build.ts` writes `docs/previews/cast-gallery.html`: every animal of the 14 lands with its name, species, place, topic and background story (`game/characters/backstories/`), and a land check across the four places an animal's land is written (`story/lands.ts`, `game/characters/roster.ts`, `scripts/blender/animals/specs.py`, the story's `home`).

- Pictures: an animal in `DRAWN` shows its painted app frame (`public/sprites/<id>/idle_01.webp`); any other shows its Blender draft (`art/animals/<id>/stand_01.webp`, gitignored, so build where the drafts were rendered), marked "Blender draft".
- Measured 2026-12-08: 67 animals, 67 agree; 14 painted, 53 Blender drafts.
- The same land check runs as a test: `game/characters/backstories/backstories.test.ts` ("every animal is mapped to its own land").
