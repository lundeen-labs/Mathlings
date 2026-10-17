"""Align the rendered frames and export them as the WebP sprites the app plays.

Each frame was drawn by editing the animal's base picture, so the character can drift a few pixels
between frames. Played in sequence that drift reads as jitter, so every frame is registered to the
base: its feet line (the lowest opaque row) and the horizontal centre of its lower body are moved
onto the base's, and one scale per animal (the base's height filling 80% of the square) is applied
to every frame. The result is a 400 px square WebP with transparency, twice the largest size the app
draws, so it stays sharp on a tablet.

Usage:
  python scripts/sprites/pack.py animal beaker
  python scripts/sprites/pack.py background grove   # the scene's 4 sunbeam frames
  python scripts/sprites/pack.py overlay leaves
"""

import argparse
import sys
from pathlib import Path

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).parent))
import cast  # noqa: E402

RAW = Path(r"E:\tmp\sprites-raw")
OUT = Path(__file__).resolve().parents[2] / "public" / "sprites"
SIZE = 400
FILL = 0.80  # the base picture's height as a share of the square
FEET = 0.93  # where the feet line sits, from the top


def anchor(im: Image.Image) -> tuple[float, float, float]:
    """(centre x of the lower body, feet line y, opaque height) of an RGBA image."""
    a = np.asarray(im.getchannel("A"), dtype=np.float32) / 255.0
    rows = np.where(a.max(axis=1) > 0.5)[0]
    top, bottom = rows.min(), rows.max()
    height = bottom - top + 1
    band = a[int(bottom - height * 0.3) : bottom + 1]
    xs = np.arange(a.shape[1], dtype=np.float32)
    cx = float((band.sum(axis=0) * xs).sum() / max(band.sum(), 1e-6))
    return cx, float(bottom), float(height)


def place(im: Image.Image, scale: float, cx: float, feet: float) -> Image.Image:
    w, h = im.size
    small = im.resize((max(1, round(w * scale)), max(1, round(h * scale))), Image.LANCZOS)
    canvas = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    canvas.alpha_composite(small, (round(SIZE / 2 - cx * scale), round(SIZE * FEET - feet * scale)))
    return canvas


def clean(im: Image.Image) -> Image.Image:
    """Drop faint halo pixels the cut-out leaves at the edge (alpha under 6%)."""
    r, g, b, a = im.split()
    a = a.point(lambda v: 0 if v < 16 else v)
    return Image.merge("RGBA", (r, g, b, a))


def head(im: Image.Image) -> tuple[float, float, float]:
    """(centre x, top y, width) of the head: the median opaque row span in the band 8-28% of the way
    down from the top of the figure. Feet and tails leave the picture when an edit drifts larger, but
    the head is always drawn whole, so it is the stable landmark to register on."""
    a = np.asarray(im.getchannel("A")) > 128
    rows = np.where(a.any(axis=1))[0]
    top, bottom = rows.min(), rows.max()
    h = bottom - top + 1
    spans = []
    for y in range(int(top + 0.08 * h), int(top + 0.28 * h) + 1):
        xs = np.where(a[y])[0]
        if len(xs):
            spans.append((xs.min(), xs.max()))
    left = float(np.median([l for l, _ in spans]))
    right = float(np.median([r for _, r in spans]))
    return (left + right) / 2, float(top), right - left + 1


def pack_animal(animal: str) -> None:
    src = RAW / animal
    bases = sorted(src.glob("base*.cut.png"))
    chosen = (src / "chosen.txt").read_text().strip() if (src / "chosen.txt").exists() else "0"
    base = clean(Image.open(src / f"base{chosen}.cut.png").convert("RGBA"))
    bcx, bfeet, bh = anchor(base)
    hx, htop, hw = head(base)
    scale = SIZE * FILL / bh
    dest = OUT / animal
    dest.mkdir(parents=True, exist_ok=True)
    total = 0
    for seq, phrases in cast.sequences(animal).items():
        for i in range(1, len(phrases) + 1):
            f = src / f"{animal}_{seq}_{i:02d}.cut.png"
            im = clean(Image.open(f).convert("RGBA"))
            fx, ftop, fw = head(im)
            # Registration on the head: an edit can redraw the whole picture a little larger or smaller
            # and shifted, so each frame is rescaled until its head is the base's width and moved so its
            # head sits where the base's head sits. A ratio outside 80-125% means the head turned or an
            # arm crossed the band, which is the pose itself, so only the position is corrected then.
            k = hw / fw if 0.8 < hw / fw < 1.25 else 1.0
            out = place_head(im, scale * k, fx, ftop, hx * scale, htop * scale, bcx * scale, bfeet * scale)
            p = dest / f"{seq}_{i:02d}.webp"
            out.save(p, "WEBP", quality=82, method=6)
            total += p.stat().st_size
    print(f"{animal}: {total // 1024} KB")


def place_head(im, s, fx, ftop, bhx, bhtop, bcx, bfeet) -> Image.Image:
    """Scale by s, then put the frame's head (fx, ftop) on the base head's spot in the base layout
    (the base is laid out with its lower-body centre at the middle and its feet on the FEET line)."""
    w, h = im.size
    small = im.resize((max(1, round(w * s)), max(1, round(h * s))), Image.LANCZOS)
    canvas = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    ox = SIZE / 2 - bcx + bhx - fx * s
    oy = SIZE * FEET - bfeet + bhtop - ftop * s
    canvas.paste(small, (round(ox), round(oy)), small)  # paste clips negative offsets; alpha_composite refuses them
    return canvas


def pack_overlay(name: str) -> None:
    src = RAW / name
    dest = OUT / "jungle"
    dest.mkdir(parents=True, exist_ok=True)
    frames = sorted(src.glob(f"{name}_*.cut.png"))
    first = clean(Image.open(frames[0]).convert("RGBA"))
    bbox = first.getchannel("A").point(lambda v: 255 if v > 16 else 0).getbbox()
    pad = 40
    box = (max(0, bbox[0] - pad), max(0, bbox[1] - pad), min(first.width, bbox[2] + pad), min(first.height, bbox[3] + pad))
    for f in frames:
        im = clean(Image.open(f).convert("RGBA")).crop(box)
        im.thumbnail((512, 512), Image.LANCZOS)
        im.save(dest / f"{f.name.split('.')[0]}.webp", "WEBP", quality=82, method=6)
    print(f"{name}: {len(frames)} frames")


def pack_background(scene: str) -> None:
    src = RAW / "background" / scene
    dest = OUT / "jungle"
    dest.mkdir(parents=True, exist_ok=True)
    total = 0
    for i in range(1, 5):
        im = Image.open(src / f"sunbeams_{i:02d}.raw.png").convert("RGB")
        if im.width < im.height * 3 // 2:
            raise SystemExit(f"{scene} sunbeams {i} is {im.width}x{im.height}: a background must stay wide, re-render it")
        im.thumbnail((1600, 1600), Image.LANCZOS)
        p = dest / f"{scene}_{i:02d}.webp"
        im.save(p, "WEBP", quality=78, method=6)
        total += p.stat().st_size
    print(f"{scene}: 4 sunbeam frames, {total // 1024} KB")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("what", choices=["animal", "overlay", "background"])
    ap.add_argument("id")
    a = ap.parse_args()
    {"animal": pack_animal, "overlay": pack_overlay, "background": pack_background}[a.what](a.id)
