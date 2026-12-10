"""Ship a land's dry plate (GPU brief §4.3 step 1, finished): the painting itself everywhere except where the
water mask says water, and the chosen Qwen-Image-Edit candidate there, blended over a feathered edge.

Why: the edit model redraws the whole picture, so its candidate alone would change grass, rocks and the drum
too. Keeping the painting's own pixels outside the water makes the plate "change nothing but the water".

Inputs:  the painting, E:/tmp/layers/<land>/dry_<n>.png, public/sprites/lands/<land>/water_mask.webp
Outputs: public/sprites/lands/<land>/dry.webp (quality 90)
Usage:   python scripts/layers/compose_dry.py waterfall --candidate 4
"""

from __future__ import annotations  # type hints may name classes before they exist

import argparse  # reads the land id and the candidate
from pathlib import Path  # file paths

import numpy as np  # array maths
from PIL import Image, ImageFilter  # picture I/O and blur

import layers_common as lc  # the land's painting, size and folders

FEATHER = 6  # px of soft edge between painting and edit, so the seam does not show
GROW = 8  # px the water mask is widened first, so spray and wet edges go with the water


def compose(land: str, candidate: int) -> Path:
    """Blend painting and candidate through the grown, feathered water mask; write dry.webp."""
    wh = lc.size(land)  # ship size
    paint = np.asarray(Image.open(lc.painting(land)).convert("RGB").resize(wh, Image.LANCZOS), np.float32)  # the painting
    edit = np.asarray(Image.open(lc.scratch(land) / f"dry_{candidate}.png").convert("RGB").resize(wh, Image.LANCZOS), np.float32)  # the dry candidate
    m = np.asarray(Image.open(lc.public_dir(land) / "water_mask.webp").convert("RGB"))  # the water mask
    water = Image.fromarray(((m[..., 0] > 127) | (m[..., 1] > 127)).astype(np.uint8) * 255)  # any water (pools or falls)
    water = water.filter(ImageFilter.MaxFilter(2 * GROW + 1))  # widen it
    alpha = np.asarray(water.filter(ImageFilter.GaussianBlur(FEATHER)), np.float32)[..., None] / 255.0  # soft blend weight
    out = paint * (1 - alpha) + edit * alpha  # painting outside, edit inside
    dest = lc.public_dir(land) / "dry.webp"  # shipped plate
    Image.fromarray(np.clip(out + 0.5, 0, 255).astype(np.uint8)).save(dest, "WEBP", quality=90, method=6)  # write it
    print(f"[dry] {land}: candidate {candidate} inside {alpha.mean():.1%} of the picture -> {dest}", flush=True)  # how much was replaced
    return dest  # the file


def main() -> None:
    """Command line: land id and chosen candidate."""
    ap = argparse.ArgumentParser()  # parser
    ap.add_argument("land")  # e.g. waterfall
    ap.add_argument("--candidate", type=int, required=True)  # the chosen dry_<n>.png
    a = ap.parse_args()  # read them
    compose(a.land, a.candidate)  # run it


if __name__ == "__main__":  # only as a script
    main()  # go
