"""Draw a land's dry plate: the same painting with every drop of water removed (GPU brief §4.3 step 1).

Inputs:  the land's full-resolution painting (E:/tmp/sprites-raw/world/<painting>.raw.png, else the shipped
         public/sprites/lands/<land>/map.webp), and ComfyUI running on 127.0.0.1:8188 with Qwen-Image-Edit 2511.
Outputs: E:/tmp/layers/<land>/dry_<n>.png, one candidate per seed, at the painting's own size. Nothing in the
         repo changes; `ship.py` copies the chosen candidate to public/sprites/lands/<land>/dry.webp.

Usage:   python scripts/layers/dry_plate.py waterfall --seeds 4
"""

from __future__ import annotations  # lets the type hints name classes before they exist

import argparse  # reads the land id and the seed count from the command line
import sys  # puts the sprites folder on the import path
from pathlib import Path  # file paths

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "sprites"))  # so generate.py (ComfyUI client) imports
import generate  # noqa: E402  the repo's ComfyUI client: post(), loaders(), the Qwen-Image-Edit graph
import layers_common as lc  # noqa: E402  the land's painting, size and scratch folder

#: What the edit model is asked to do. It names what stays (style, light, framing) as firmly as what goes,
#: because an edit model that is only told "remove the water" also repaints the rocks and the light.
PROMPT = (
    "The same scene with all water removed: the waterfalls, pools, river and splashes are gone. "
    "Where water was, show dry rock pool basins and a wet dark stone riverbed; where the waterfalls fell, show natural "
    "rounded rock cliff faces with moss streaks, painted like the other rocks in the scene (no blocks, no stairs). "
    "Keep everything else exactly the same: same art style, same lighting, same rocks, plants, bridge, "
    "drum, slide, path and framing. No mist, no rainbow over the water, no text."
)


def draw(land: str, seeds: int, start: int = 0) -> list[Path]:
    """Ask Qwen-Image-Edit for `seeds` dry plates of `land`; return the saved candidate paths."""
    src = lc.painting(land)  # the full-resolution painting this land ships
    w, h = generate.BG_EDIT  # the edit model's working size for 1664x928 paintings (multiples of 16)
    out_dir = lc.scratch(land)  # E:/tmp/layers/<land>/
    written: list[Path] = []  # candidates saved so far
    for n in range(start, start + seeds):  # one edit per seed, numbered from `start`
        files = generate.edit_image(src, PROMPT, seed=1000 + n, prefix=f"dry_{land}_{n}", cutout=False, size=(w, h))  # run the edit graph
        raw = next(f for f in files if "_raw_" in f.name)  # the uncut picture (no background removal on a land)
        dest = out_dir / f"dry_{n}.png"  # where this candidate is kept
        lc.resize_to(raw, dest, lc.size(land))  # back to the painting's own size so it lines up pixel for pixel
        written.append(dest)  # remember it for the caller
        print(f"[dry] {land} seed {n}: {dest}", flush=True)  # progress line
    return written  # every candidate path


def main() -> None:
    """Command line: the land id and how many candidates to draw."""
    ap = argparse.ArgumentParser()  # parser for the two arguments
    ap.add_argument("land")  # e.g. waterfall
    ap.add_argument("--seeds", type=int, default=4)  # the brief asks for 4 candidates
    ap.add_argument("--start", type=int, default=0)  # first candidate number (a second round keeps the first round's files)
    args = ap.parse_args()  # read them
    draw(args.land, args.seeds, args.start)  # draw the candidates


if __name__ == "__main__":  # run only when called as a script
    main()  # go
