"""The layers preview of a land (GPU brief §4.3 step 4): the painting, the dry plate, the depth map and the
water mask side by side, plus the mask tinted over the painting, labelled. One PNG for docs/previews.

Inputs:  the painting and public/sprites/lands/<land>/{dry,depth,water_mask}.webp
Outputs: the PNG named on the command line (waterfall: docs/previews/waterfall-layers.png;
         other lands: docs/previews/lands/<land>-layers.png)
Usage:   python scripts/layers/preview.py waterfall docs/previews/waterfall-layers.png
"""

from __future__ import annotations  # type hints may name classes before they exist

import argparse  # reads the land id and output path
from pathlib import Path  # file paths

import numpy as np  # array maths
from PIL import Image, ImageDraw, ImageFont  # picture I/O and labels

import layers_common as lc  # the land's painting, size and folders

TILE = (832, 464)  # each panel: half the 1664x928 painting
LABEL_H = 34  # label strip height in px
OKABE_BLUE = (0, 114, 178)  # Okabe-Ito blue: pools and river
OKABE_ORANGE = (230, 159, 0)  # Okabe-Ito orange: falls


def _font() -> ImageFont.ImageFont:
    """A readable label font (Segoe UI on Windows), else Pillow's default."""
    try:  # Windows font
        return ImageFont.truetype("segoeui.ttf", 22)  # 22 px
    except OSError:  # not on this machine
        return ImageFont.load_default()  # fallback


def _panel(im: Image.Image, label: str) -> Image.Image:
    """`im` scaled into a tile with `label` in a strip above it."""
    p = Image.new("RGB", (TILE[0], TILE[1] + LABEL_H), (24, 24, 32))  # dark panel
    p.paste(im.convert("RGB").resize(TILE, Image.LANCZOS), (0, LABEL_H))  # the picture under the strip
    ImageDraw.Draw(p).text((10, 4), label, fill=(240, 240, 240), font=_font())  # the label
    return p  # finished panel


def preview(land: str, dest: Path) -> Path:
    """Build the 3x2 sheet and write it to `dest`."""
    d = lc.public_dir(land)  # shipped layers
    wh = lc.size(land)  # painting size
    paint = Image.open(lc.painting(land)).convert("RGB").resize(wh, Image.LANCZOS)  # the painting
    dry = Image.open(d / "dry.webp").convert("RGB")  # dry plate
    depth = Image.open(d / "depth.webp").convert("L")  # depth, near = white
    m = np.asarray(Image.open(d / "water_mask.webp").convert("RGB"))  # mask: R pools, G falls
    pools, falls = m[..., 0] > 127, m[..., 1] > 127  # the two water kinds
    mask_view = np.zeros((*pools.shape, 3), np.uint8)  # colour-blind-safe view of the mask
    mask_view[pools] = OKABE_BLUE  # pools in blue
    mask_view[falls] = OKABE_ORANGE  # falls in orange
    tint = np.asarray(paint, np.float32)  # the painting as floats
    a = (pools | falls)[..., None] * 0.55  # tint strength where there is water
    tint = tint * (1 - a) + mask_view.astype(np.float32) * a  # tint the water
    stacked = np.asarray(dry, np.float32) * 0.5 + np.asarray(depth.convert("RGB"), np.float32) * 0.5  # dry plate seen through its depth
    panels = [  # the six panels, left to right, top to bottom
        _panel(paint, "1. Painting (as shipped today)"),
        _panel(dry, "2. Dry plate: water removed, all else original"),
        _panel(depth.convert("RGB"), "3. Depth of the dry plate (near = white)"),
        _panel(Image.fromarray(mask_view), "4. Water mask: blue = pools/river, orange = falls"),
        _panel(Image.fromarray(np.clip(tint, 0, 255).astype(np.uint8)), "5. Mask over the painting (check fit)"),
        _panel(Image.fromarray(np.clip(stacked, 0, 255).astype(np.uint8)), "6. Dry plate and depth stacked"),
    ]
    w, h = panels[0].size  # one panel's size
    sheet = Image.new("RGB", (w * 3, h * 2), (24, 24, 32))  # the sheet
    for i, p in enumerate(panels):  # place them
        sheet.paste(p, ((i % 3) * w, (i // 3) * h))  # 3 columns, 2 rows
    dest.parent.mkdir(parents=True, exist_ok=True)  # make the folder
    sheet.save(dest, optimize=True)  # write the PNG
    print(f"[preview] {land}: {dest} ({dest.stat().st_size // 1024} KB)", flush=True)  # size check
    return dest  # the file


def main() -> None:
    """Command line: land id and output PNG."""
    ap = argparse.ArgumentParser()  # parser
    ap.add_argument("land")  # e.g. waterfall
    ap.add_argument("out")  # e.g. docs/previews/waterfall-layers.png
    a = ap.parse_args()  # read them
    preview(a.land, Path(a.out))  # run it


if __name__ == "__main__":  # only as a script
    main()  # go
