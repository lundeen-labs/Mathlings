"""Pack a relit 3D chibi's renders into the land-specific sprites the app plays (GPU brief §4.2).

  python scripts/sprites/pack_relit.py pixel waterfall swap_spring

Reads E:/tmp/relight/<id>-<land>/ (from scripts/blender/characters/relight.py) and writes
public/sprites/<id>-<land>/: idle_01..04, blink_01, celebrate1_01..04 and shadow.webp, 264 px squares on the
same anchor as public/sprites/<id>/ (pack.py's: the idle_01 figure 80% of the square tall, its feet line at 93%
from the top, its lower body centred). One scale and offset from idle_01 serve every frame, so the hop really
leaves the ground. Each frame gets a 2 px ink edge (the sprites' soft outline). Then the check preview
docs/previews/<id>-on-<land>.png: the animal at its stage in the land's painting, today's 2D sprite beside it.
Runs in a Python with Pillow and numpy (the ComfyUI venv); Blender for Windows has no Pillow.
"""

from __future__ import annotations  # type hints may name classes before they exist

import json  # land-maps.json and the light rigs
import sys  # command-line arguments
from pathlib import Path  # file paths

from PIL import Image, ImageDraw, ImageFilter, ImageFont  # compositing

sys.path.insert(0, str(Path(__file__).resolve().parent))  # so pack.py imports
from pack import FEET, FILL, SIZE, anchor, place  # noqa: E402  the sprites' one anchor convention

ROOT = Path(__file__).resolve().parents[2]  # the repo root
RAW = Path(r"E:\tmp\relight")  # relight.py's renders
INK = (52, 36, 30)  # the sprites' dark brown outline colour
EDGE = 5  # MaxFilter size: a 2 px ink ring around the figure at 264 px
GUIDE_SHARE = 0.09  # a guide's box is 9% of the painting's width (LAND_GUIDE_SHARE in world/landMaps.ts)
GROUND_SHADOW = 0.28  # the app's own CSS ground shadow opacity, drawn under the 2D sprite for comparison


def ink(im: Image.Image) -> Image.Image:
    """`im` (RGBA) with a soft ink ring behind it: the figure's silhouette grown by 2 px, filled with INK."""
    ring = im.getchannel("A").filter(ImageFilter.MaxFilter(EDGE)).filter(ImageFilter.GaussianBlur(0.6))  # grown, slightly soft
    out = Image.new("RGBA", im.size, (*INK, 0))  # the ink layer
    out.putalpha(ring)  # shaped like the grown silhouette
    out.alpha_composite(im)  # the figure on top
    return out  # outlined figure


def pack(aid: str, land: str) -> Path:
    """Write the relit sprite set for `aid` in `land`; returns its folder."""
    src = RAW / f"{aid}-{land}"  # the renders
    base = Image.open(src / "idle_01.png").convert("RGBA")  # the resting frame sets the anchor
    cx, feet, height = anchor(base)  # its lower-body centre, feet line and height
    scale = SIZE * FILL / height  # one scale for every frame
    dest = ROOT / "public" / "sprites" / f"{aid}-{land}"  # the land's set
    dest.mkdir(parents=True, exist_ok=True)  # make it
    for f in sorted(src.glob("*.png")):  # every render
        frame = place(Image.open(f).convert("RGBA"), scale, cx, feet)  # same transform as idle_01
        if f.stem == "shadow":  # the shadow alone
            opacity = json.loads((ROOT / "scripts" / "blender" / "characters" / "land_lights.json").read_text(encoding="utf-8"))[land]["shadow"]["opacity"]  # the land's shadow strength
            a = frame.getchannel("A").point(lambda v: round(v * opacity))  # thinned to the land's strength
            frame = Image.new("RGBA", frame.size, (18, 32, 24, 0))  # a dark green-black, like shade on moss
            frame.putalpha(a)  # shaped like the cast shadow
        else:  # a sprite frame
            frame = ink(frame)  # add the ink edge
        frame.save(dest / f"{f.stem}.webp", "WEBP", quality=88, method=6)  # the app's format
    print(f"[pack_relit] {dest} ({len(list(dest.glob('*.webp')))} files, scale {scale:.4f}, feet at {FEET:.0%})")  # report
    return dest  # the set


def _font(size: int) -> ImageFont.ImageFont:
    """Segoe UI or Arial at `size` px, else Pillow's default."""
    for name in ("segoeui.ttf", "arial.ttf"):  # common Windows fonts
        try:  # may be missing
            return ImageFont.truetype(name, size)  # found
        except OSError:  # not installed
            continue  # next
    return ImageFont.load_default()  # fallback


def _at_stage(painting: Image.Image, sprite: Image.Image, shadow: Image.Image | None, x: int, y: int) -> Image.Image:
    """A copy of `painting` with `sprite` in the guide's box at stage (x, y): box bottom-centre on the stage,
    as world/LandPainting.tsx places it; `shadow` (same box) under it, else the app's CSS ellipse shadow."""
    out = painting.copy()  # leave the painting alone
    box = round(painting.width * GUIDE_SHARE)  # the guide box size in painting pixels
    left, top = x - box // 2, y - box  # its top-left corner
    if shadow is not None:  # the relit cast shadow
        out.alpha_composite(shadow.resize((box, box), Image.LANCZOS), (left, top))  # under the animal
    else:  # today's app: a blurred ellipse at the feet (GROUND_SHADOW in LandPainting.tsx)
        layer = Image.new("RGBA", out.size, (0, 0, 0, 0))  # its own layer
        ImageDraw.Draw(layer).ellipse((left + 0.18 * box, top + 0.91 * box, left + 0.82 * box, top + 1.03 * box), fill=(20, 30, 40, round(255 * GROUND_SHADOW)))  # the ellipse
        out.alpha_composite(layer.filter(ImageFilter.GaussianBlur(3)))  # soft
    out.alpha_composite(sprite.resize((box, box), Image.LANCZOS), (left, top))  # the animal
    return out  # composited


def preview(aid: str, land: str, stage: str) -> Path:
    """docs/previews/<id>-on-<land>.png: the whole land with the relit animal at `stage`, then 3x close-ups of
    today's 2D sprite and the relit 3D one at the same spot, then the relit frames."""
    lm = json.loads((ROOT / "world" / "land-maps.json").read_text(encoding="utf-8"))[land]  # the land's map
    x, y = lm["stages"][stage]["x"], lm["stages"][stage]["y"]  # the stage, in painting pixels
    painting = Image.open(ROOT / "public" / "sprites" / "lands" / land / "map.webp").convert("RGBA").resize((lm["width"], lm["height"]), Image.LANCZOS)  # the land as the app shows it
    relit = Image.open(ROOT / "public" / "sprites" / f"{aid}-{land}" / "idle_01.webp").convert("RGBA")  # the relit animal
    shadow = Image.open(ROOT / "public" / "sprites" / f"{aid}-{land}" / "shadow.webp").convert("RGBA")  # its shadow
    old = Image.open(ROOT / "public" / "sprites" / aid / "idle_01.webp").convert("RGBA")  # today's sprite
    new_land, old_land = _at_stage(painting, relit, shadow, x, y), _at_stage(painting, old, None, x, y)  # both placements
    zoom = (x - 200, y - 230, x + 200, y + 40)  # the close-up window around the stage
    zw, zh = (zoom[2] - zoom[0]) * 2, (zoom[3] - zoom[1]) * 2  # 2x size
    W = lm["width"]  # sheet width
    frames = sorted((ROOT / "public" / "sprites" / f"{aid}-{land}").glob("*.webp"))  # every relit file
    sheet = Image.new("RGBA", (W, lm["height"] + 60 + zh + 60 + 180), (236, 238, 240, 255))  # the card
    d, font = ImageDraw.Draw(sheet), _font(28)  # labels
    sheet.alpha_composite(new_land, (0, 0))  # the whole land with the relit animal
    y1 = lm["height"] + 50  # close-up row
    gap = (W - 2 * zw) // 3  # spacing
    for i, (img, label) in enumerate(((old_land, "Today: 2D sprite + CSS shadow"), (new_land, "3D model relit by the land + cast shadow"))):  # the two close-ups
        sheet.alpha_composite(img.crop(zoom).resize((zw, zh), Image.LANCZOS), (gap + i * (zw + gap), y1))  # 2x close-up
        d.text((gap + i * (zw + gap), y1 - 40), label, font=font, fill=(34, 40, 49, 255))  # its label
    y2 = y1 + zh + 50  # frames row
    tile = Image.new("RGBA", (150, 150), (90, 187, 85, 255))  # moss-coloured tile so edges show
    for i, f in enumerate(frames):  # each relit file
        t = tile.copy()  # a tile
        t.alpha_composite(Image.open(f).convert("RGBA").resize((150, 150), Image.LANCZOS))  # the frame on it
        sheet.alpha_composite(t, (20 + i * 162, y2))  # in a row
        d.text((20 + i * 162, y2 + 152), f.stem, font=_font(16), fill=(34, 40, 49, 255))  # its name
    out = ROOT / "docs" / "previews" / f"{aid}-on-{land}.png"  # destination
    sheet.convert("RGB").save(out, optimize=True)  # flat PNG
    print(f"[pack_relit] {out} {out.stat().st_size // 1024} KB")  # report
    return out  # the preview


if __name__ == "__main__":  # command line: id land stage
    pack(sys.argv[1], sys.argv[2])  # the sprite set
    preview(sys.argv[1], sys.argv[2], sys.argv[3])  # the check picture
