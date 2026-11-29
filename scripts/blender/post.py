"""The Pillow half of the piece pipeline (no bpy): finish a raw Blender render into a shipped sprite,
and draw look-at-it previews.

finish   The render comes in at SUPERSAMPLE x the shipped size with a transparent film. It is
         1. downscaled on premultiplied alpha (LANCZOS), so the ink edge stays dark instead of haloing;
         2. trimmed to the opaque pixels (alpha > 8 of 255, which drops stray anti-aliasing specks);
         3. placed in the asset's box, centred (or standing on the floor for anchor="bottom"),
            shrunk only if it would not fit;
         4. written as WebP with alpha at the kit's quality and method.
preview  The sprite on the app's light background and on a crop of a land painting, at its largest
         display size (2x device pixels) and at half that (a phone), beside a character for scale.

Called in-process by `stylekit.run_post` when Blender's Python has Pillow, else as a script:
  python scripts/blender/post.py finish '{"raw": ..., "webp": ..., "size": [w, h], ...}'
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw

ALPHA_FLOOR = 8
#: The app's page background (--color-bg in src/index.css).
LIGHT = (0xFB, 0xF9, 0xF4, 255)


def _resize(im: Image.Image, size: tuple[int, int]) -> Image.Image:
    """Resample RGBA on premultiplied alpha, so transparent pixels never bleed colour into edges."""
    return im.convert("RGBa").resize(size, Image.LANCZOS).convert("RGBA")


def finish(job: dict) -> None:
    raw = Image.open(job["raw"]).convert("RGBA")
    w, h = job["size"]
    ss = int(job["supersample"])
    small = _resize(raw, (raw.width // ss, raw.height // ss))
    mask = small.getchannel("A").point(lambda a: 255 if a > ALPHA_FLOOR else 0)
    box = mask.getbbox()
    if box is None:
        raise ValueError(f"{job['raw']}: the render is empty")
    art = small.crop(box)
    if art.width > w or art.height > h:  # not expected: the camera frames with room to spare
        k = min(w / art.width, h / art.height)
        art = _resize(art, (max(1, round(art.width * k)), max(1, round(art.height * k))))
    canvas = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    x = (w - art.width) // 2
    y = (h - art.height) if job.get("anchor") == "bottom" else (h - art.height) // 2
    canvas.paste(art, (x, y))
    out = Path(job["webp"])
    out.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(out, "WEBP", quality=int(job["quality"]), method=int(job["method"]), alpha_quality=100, exact=False)


def preview(job: dict) -> None:
    sprite = Image.open(job["sprite"]).convert("RGBA")
    d = int(job["density"])
    css_w, css_h = job["css"]
    big = sprite  # the largest display size, in 2x device pixels
    small = _resize(sprite, (max(1, sprite.width // 2), max(1, sprite.height // 2)))  # half: a phone board
    ref = Image.open(job["reference"]).convert("RGBA")  # a character sprite: 264 px = 132 CSS px at 2x
    ref = _resize(ref, (ref.width * d // 2, ref.height * d // 2))
    pad = 24
    panel_w = pad * 4 + ref.width + big.width + small.width
    panel_h = pad * 2 + max(ref.height, big.height)

    backdrop = Image.open(job["backdrop"]).convert("RGBA")
    fx, fy = job.get("focus", (0.5, 0.5))
    # the painting fills a ~1280 CSS px wide screen: one painting px is about 0.77 CSS px, so at 2x
    # device pixels it is drawn about 1.54x larger; crop the matching region round the focus point
    k = 1280 / backdrop.width * d
    cw, ch = round(panel_w / k), round(panel_h / k)
    cx = min(max(0, round(fx * backdrop.width - cw / 2)), backdrop.width - cw)
    cy = min(max(0, round(fy * backdrop.height - ch / 2)), backdrop.height - ch)
    painted = backdrop.crop((cx, cy, cx + cw, cy + ch)).resize((panel_w, panel_h), Image.LANCZOS)

    sheet = Image.new("RGBA", (panel_w, panel_h * 2 + 8), (255, 255, 255, 255))
    for row, bg in enumerate((Image.new("RGBA", (panel_w, panel_h), LIGHT), painted)):
        panel = bg.copy()
        x = pad
        panel.alpha_composite(ref, (x, panel_h - pad - ref.height))
        x += ref.width + pad
        panel.alpha_composite(big, (x, panel_h - pad - big.height))
        x += big.width + pad
        panel.alpha_composite(small, (x, panel_h - pad - small.height))
        sheet.alpha_composite(panel, (0, row * (panel_h + 8)))
    ImageDraw.Draw(sheet).text((6, 4), f"{Path(job['sprite']).name}  {css_w}x{css_h} CSS px", fill=(43, 35, 64, 255))
    out = Path(job["out"])
    out.parent.mkdir(parents=True, exist_ok=True)
    sheet.convert("RGB").save(out)


if __name__ == "__main__":
    globals()[sys.argv[1]](json.loads(sys.argv[2]))
