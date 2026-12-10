"""Pack an animal's extended library (cast_extras.EXTRAS) and write the manifest the app reads.

Only extras whose every frame has been drawn are packed, so an animal part-way through painting ships
what it has. The frames are registered exactly like the core frames (`pack.pack_animal`: on the head, one
scale per animal, 264 px WebP). The manifest `public/sprites/<id>/extras.json` lists each packed extra as
{"name", "of" (the core state it varies), "frames"}, in catalogue order; the app rotates through them
(game/characters/extras.ts) and plays the core sequence when the list is empty or the file is absent.
Usage: python scripts/sprites/pack.py extras <id>
"""

import json  # the manifest
import cast_extras  # the catalogue: names, core states, frame phrases
import pack  # pack_animal (registration and export), RAW and OUT folders, FRAMES subfolder


def drawn(animal: str, name: str, count: int) -> bool:
    """Whether every frame of extra `name` (`count` frames) has been drawn and cut out for `animal`.
    Reads the raw folder only; returns True when all `<animal>_<name>_NN.cut.png` files exist."""
    src = pack.RAW / animal / pack.FRAMES  # where generate.py keeps the frames
    return all((src / f"{animal}_{name}_{i:02d}.cut.png").exists() for i in range(1, count + 1))  # every frame present


def pack_extras(animal: str) -> list[dict]:
    """Pack every fully drawn extra of `animal` into public/sprites/<animal>/ and write extras.json.
    Returns the manifest rows written; prints RE-ROLL lines (via pack_animal) for frames that look wrong."""
    seqs = cast_extras.extra_sequences(animal)  # every extra's phrases for this animal
    ready = {n: ph for n, ph in seqs.items() if drawn(animal, n, len(ph))}  # only extras drawn in full
    if ready:  # something to pack
        pack.pack_animal(animal, ready)  # same registration and export as the core frames
    rows = [r for r in cast_extras.catalogue() if r["name"] in ready]  # manifest rows, catalogue order
    dest = pack.OUT / animal  # the animal's shipped folder
    dest.mkdir(parents=True, exist_ok=True)  # made if this is the first thing packed
    (dest / "extras.json").write_text(json.dumps(rows, indent=1) + "\n", encoding="utf-8")  # what the app reads
    print(f"{animal} extras: {len(rows)} of {len(seqs)} sequences, {sum(r['frames'] for r in rows)} frames")  # summary
    return rows  # for callers and tests
