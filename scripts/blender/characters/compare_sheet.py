"""Side-by-side check sheet for a 3D chibi against its sprite (GPU brief §4.1 step 7, §1 test 3).

  python scripts/blender/characters/compare_sheet.py pixel E:/tmp/pixel3d docs/previews/pixel-3d-vs-sprite.png

Top row: the sprite's idle_01 (public/sprites/<id>/idle_01.webp) next to the 3D idle_01 pose render, the same
height. Bottom row: the 8-view turntable. Light grey card so the transparent edges show. Needs Pillow, so it
runs in a normal Python (Blender for Windows has none), e.g. the ComfyUI venv.
"""

from __future__ import annotations  # type hints may name classes before they exist

import sys  # command-line arguments
from pathlib import Path  # file paths

from PIL import Image, ImageDraw, ImageFont  # image compositing and labels

ROOT = Path(__file__).resolve().parents[3]  # the repo root
CARD = (236, 238, 240, 255)  # light grey background
INK = (34, 40, 49, 255)  # label colour
HERO = 620  # height of the two big top-row pictures, in pixels
TILE = 300  # size of each turntable view
PAD = 24  # gap between pictures


def _font(size: int) -> ImageFont.ImageFont:
    """A readable sans font at `size` px: Segoe UI on Windows, Pillow's default elsewhere."""
    for name in ("segoeui.ttf", "arial.ttf", "DejaVuSans.ttf"):  # common system fonts
        try:  # this one may be missing
            return ImageFont.truetype(name, size)  # found it
        except OSError:  # not installed
            continue  # try the next
    return ImageFont.load_default()  # fallback bitmap font


def _fit(img: Image.Image, h: int) -> Image.Image:
    """`img` cropped to its visible pixels and scaled to height `h`, keeping its shape."""
    box = img.getchannel("A").getbbox() or (0, 0, img.width, img.height)  # visible area
    img = img.crop(box)  # trim transparent margins
    return img.resize((max(1, round(img.width * h / img.height)), h), Image.LANCZOS)  # scale to height


def sheet(aid: str, renders: Path, out: Path) -> Path:
    """Build the sheet for animal `aid` from the renders in `renders` and save it to `out` (PNG)."""
    sprite = _fit(Image.open(ROOT / "public" / "sprites" / aid / "idle_01.webp").convert("RGBA"), HERO)  # the 2D original
    pose = _fit(Image.open(renders / "idle_01_pose.png").convert("RGBA"), HERO)  # the 3D pose
    turns = sorted(renders.glob("turn_*.png"))  # the turntable views, by azimuth
    width = max(sprite.width + pose.width + 3 * PAD, len(turns) // 2 * (TILE + PAD) + PAD)  # the wider of the two rows
    rows = (len(turns) + 3) // 4  # turntable rows of four
    height = 70 + HERO + 50 + rows * (TILE + 40) + PAD  # titles, top row, turntable rows
    canvas = Image.new("RGBA", (width, height), CARD)  # the card
    draw = ImageDraw.Draw(canvas)  # for labels
    big, small = _font(30), _font(20)  # title and caption fonts
    left = (width - sprite.width - pose.width - PAD) // 2  # centre the top pair
    draw.text((left, 22), "2D sprite (idle_01)", font=big, fill=INK)  # label the sprite
    draw.text((left + sprite.width + PAD, 22), "3D model, idle frame 0", font=big, fill=INK)  # label the render
    canvas.alpha_composite(sprite, (left, 70))  # the sprite
    canvas.alpha_composite(pose, (left + sprite.width + PAD, 70))  # the 3D pose
    y0 = 70 + HERO + 50  # where the turntable starts
    tile_left = (width - 4 * TILE - 3 * PAD) // 2  # centre the grid
    for i, path in enumerate(turns):  # each view
        img = Image.open(path).convert("RGBA")  # the view
        img.thumbnail((TILE, TILE), Image.LANCZOS)  # fit the tile
        x = tile_left + (i % 4) * (TILE + PAD)  # column
        y = y0 + (i // 4) * (TILE + 40)  # row
        canvas.alpha_composite(img, (x + (TILE - img.width) // 2, y + (TILE - img.height) // 2))  # centred in its tile
        draw.text((x, y + TILE + 4), f"{int(path.stem.split('_')[1])}°", font=small, fill=INK)  # its azimuth
    out.parent.mkdir(parents=True, exist_ok=True)  # make the previews folder
    canvas.convert("RGB").save(out, optimize=True)  # flat PNG
    print(f"[sheet] {out} {canvas.width}x{canvas.height} {out.stat().st_size // 1024} KB")  # report
    return out  # where it went


if __name__ == "__main__":  # command line
    sheet(sys.argv[1], Path(sys.argv[2]), ROOT / sys.argv[3])  # id, render folder, output path
