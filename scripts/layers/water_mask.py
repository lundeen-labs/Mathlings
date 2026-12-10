"""Water mask of a land: where the painting has water that the dry plate does not (GPU brief §4.3 step 3).

Inputs:  the painting (layers_common.painting), the chosen dry-plate candidate E:/tmp/layers/<land>/dry_<n>.png, and
         the old motion mask public/sprites/lands/<land>/mask_map.webp (its red channel is the earlier guess at the water).
Outputs: public/sprites/lands/<land>/water_mask.webp at the painting's size, lossless.
         Red = still and flowing water lying flat (pools, river). Green = falling water (the falls).
Method:  the edit model redraws the whole picture (about half the pixels move past DIFF_T), so the difference
         alone is not the water. A pixel is water when it changed past DIFF_T AND its colour in the painting is a water
         colour (turquoise-to-blue, or pale blue-white foam). Cleaned with a morphological open/close, holes filled,
         small islands dropped. A difference pixel is "falls" when the water is
         bright, low-saturation white-blue and the run of difference above it is tall and narrow (water that
         hangs), else "pool". The old mask's red channel is added where it agrees with the difference.
Usage:   python scripts/layers/water_mask.py waterfall
"""

from __future__ import annotations  # type hints may name classes before they exist

import argparse  # reads the land id
import json  # reads the hand clean-up boxes
from pathlib import Path  # file paths

import numpy as np  # array maths
from PIL import Image, ImageFilter  # picture I/O and morphology filters

import layers_common as lc  # the land's painting, size and folders

DIFF_T = 14.0  # Lab distance above which a pixel changed between painting and dry plate (JND is about 2.3; paint noise is about 6-10)
MIN_ISLAND = 0.0004  # drop changed blobs smaller than this share of the picture (stray leaves the edit redrew)
FALL_RUN = 12  # a pixel is in a fall when at least this many water pixels stand in its column directly above it
HAND = Path(__file__).with_name("hand_edits.json")  # per-land hand clean-up boxes


def _lab(im: Image.Image) -> np.ndarray:
    """The picture in CIE Lab as a float array (height, width, 3)."""
    return np.asarray(im.convert("RGB").convert("LAB"), dtype=np.float32) * np.array([100 / 255, 1, 1], np.float32)  # PIL's L is 0..255: scale to 0..100


def _clean(mask: np.ndarray) -> np.ndarray:
    """Open then close a boolean mask (5 px) and drop islands smaller than MIN_ISLAND of the picture."""
    im = Image.fromarray((mask * 255).astype(np.uint8))  # to a picture for the filters
    im = im.filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MaxFilter(5))  # open: removes specks
    im = im.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(5))  # close: fills pinholes
    m = np.asarray(im) > 127  # back to boolean
    from scipy import ndimage  # connected-component labelling

    lab, n = ndimage.label(m)  # number each separate blob
    sizes = ndimage.sum(m, lab, range(1, n + 1))  # pixels per blob
    keep = np.zeros(n + 1, bool)  # which blobs survive
    keep[1:] = sizes >= MIN_ISLAND * m.size  # only blobs big enough
    return keep[lab]  # mask of surviving blobs


def _run_above(m: np.ndarray) -> np.ndarray:
    """For each pixel, how many consecutive changed pixels stand directly above it in its column."""
    run = np.zeros(m.shape, np.int32)  # the counts
    for y in range(1, m.shape[0]):  # top to bottom
        run[y] = np.where(m[y - 1], run[y - 1] + 1, 0)  # one more than the pixel above when that one changed, else 0
    return run  # counts per pixel


def streaky(v: np.ndarray, win: int = 21, ratio: float = 1.5) -> np.ndarray:
    """Pixels whose neighbourhood is streaked top-to-bottom: the left-right brightness gradient, averaged over a
    `win` px box, is `ratio` times the up-down one. Falling water is drawn as vertical streaks; pools ripple in
    horizontal bands, so this tells them apart better than colour."""
    from scipy import ndimage  # box filter
    gx = np.abs(np.diff(v, axis=1, append=v[:, -1:]))  # brightness change left to right
    gy = np.abs(np.diff(v, axis=0, append=v[-1:, :]))  # brightness change top to bottom
    return ndimage.uniform_filter(gx, win) > ratio * ndimage.uniform_filter(gy, win)  # vertical streaks dominate


def water_colour(hsv: np.ndarray) -> np.ndarray:
    """Pixels whose painting colour is water: turquoise-to-blue body, or pale blue-white foam and falls."""
    h, s, v = hsv[..., 0] * 360.0, hsv[..., 1], hsv[..., 2]  # hue degrees, saturation and value 0..1
    body = (h > 160) & (h < 220) & (s > 0.12) & (v > 0.35)  # the turquoise pools and river
    foam = (v > 0.78) & (s < 0.28) & ((h > 150) & (h < 240) | (s < 0.08))  # white water: foam, spray, falls
    return body | foam  # either


def mask(land: str, candidate: int) -> Path:
    """Build and write the land's water mask; return its path."""
    wh = lc.size(land)  # the painting's size
    paint = Image.open(lc.painting(land)).convert("RGB").resize(wh, Image.LANCZOS)  # the painting at ship size
    dry = Image.open(lc.scratch(land) / f"dry_{candidate}.png").convert("RGB").resize(wh, Image.LANCZOS)  # the chosen candidate at the same size
    dist = np.linalg.norm(_lab(paint) - _lab(dry), axis=2)  # how much each pixel changed (Lab distance)
    hsv = np.asarray(paint.convert("HSV"), dtype=np.float32) / 255.0  # hue, saturation, value 0..1
    from scipy import ndimage  # hole filling
    changed = _clean(ndimage.binary_fill_holes(_clean((dist > DIFF_T) & water_colour(hsv))))  # water that the edit took out, cleaned and filled
    old = lc.public_dir(land) / "mask_map.webp"  # the earlier motion mask
    if old.exists():  # some lands have one
        red = np.asarray(Image.open(old).convert("RGB").resize(wh, Image.BILINEAR))[..., 0] > 127  # its water guess
        changed |= red & (dist > DIFF_T * 0.5)  # add it only where the pixels also changed a little
    whiteish = (hsv[..., 2] > 0.55) & (hsv[..., 1] < 0.50)  # bright, pale: falling water is whiter than the turquoise pools
    falls = changed & whiteish & streaky(hsv[..., 2]) & (_run_above(changed) >= FALL_RUN)  # pale, vertically streaked water in a tall run
    falls = _clean(ndimage.binary_closing(falls, iterations=4))  # join the fall's streaks into one sheet, then tidy
    falls &= changed  # never outside the water
    edits = json.loads(HAND.read_text(encoding="utf-8")).get(land, {})  # this land's hand clean-up
    for x0, y0, x1, y1 in edits.get("exclude", []):  # boxes that are never water
        changed[y0:y1, x0:x1] = False  # not water
        falls[y0:y1, x0:x1] = False  # not falls either
    for kind, val in (("falls", True), ("pools", False)):  # boxes forcing one kind
        for x0, y0, x1, y1 in edits.get(kind, []):  # each box
            falls[y0:y1, x0:x1] = changed[y0:y1, x0:x1] & val  # falls inside a falls box, none inside a pools box
    pools = changed & ~falls  # the rest of the water lies flat
    out = np.zeros((wh[1], wh[0], 3), np.uint8)  # RGB mask
    out[..., 0] = pools * 255  # red = pools and river
    out[..., 1] = falls * 255  # green = falls
    dest = lc.public_dir(land) / "water_mask.webp"  # shipped mask
    Image.fromarray(out, "RGB").save(dest, "WEBP", lossless=True)  # lossless keeps hard 0/255 edges
    print(f"[mask] {land}: pools {pools.mean():.1%}, falls {falls.mean():.1%} of the picture -> {dest}", flush=True)  # coverage
    return dest  # the shipped file


def main() -> None:
    """Command line: one land id."""
    ap = argparse.ArgumentParser()  # parser
    ap.add_argument("land")  # e.g. waterfall
    ap.add_argument("--candidate", type=int, required=True)  # which dry_<n>.png was chosen
    a = ap.parse_args()  # read them
    mask(a.land, a.candidate)  # run it


if __name__ == "__main__":  # only when run as a script
    main()  # go
