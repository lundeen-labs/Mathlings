"""Align the rendered frames and export them as the WebP sprites the app plays.

Each frame was drawn by editing the animal's base picture, so the character can drift a few pixels
between frames. Played in sequence that drift reads as jitter, so every frame is registered to the
base: its feet line (the lowest opaque row) and the horizontal centre of its lower body are moved
onto the base's, and one scale per animal (the base's height filling 80% of the square) is applied
to every frame. The result is a 264 px square WebP with transparency, twice the largest size the app
draws (132 px), so it stays sharp on a tablet.

The idle breathing loop is not drawn by the model at all: its four frames are the base picture itself,
stretched upward from the feet by 0, 1.2, 2.2 and 1.2%, so the breath can never change the pose or
drop a prop (it did for five animals before 2026-10-17).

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
from generate import FRAMES, REF_FILL  # noqa: E402

RAW = Path(r"E:\tmp\sprites-raw")
OUT = Path(__file__).resolve().parents[2] / "public" / "sprites"
SIZE = 264
# The idle loop: the base stretched upward from its feet line by these amounts, one per frame.
BREATH = (0.0, 0.012, 0.022, 0.012)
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
    chosen = (src / "chosen.txt").read_text().strip() if (src / "chosen.txt").exists() else "0"
    base = clean(Image.open(src / f"base{chosen}.cut.png").convert("RGBA"))
    bcx, bfeet, bh = anchor(base)
    hx, htop, hw = head(base)
    scale = SIZE * FILL / bh
    dest = OUT / animal
    dest.mkdir(parents=True, exist_ok=True)
    total = 0
    problems: list[str] = []
    for seq, phrases in cast.sequences(animal).items():
        for i in range(1, len(phrases) + 1):
            p = dest / f"{seq}_{i:02d}.webp"
            if seq == "idle":
                out = breathe(base, scale, bcx, bfeet, BREATH[(i - 1) % len(BREATH)])
            else:
                f = src / FRAMES / f"{animal}_{seq}_{i:02d}.cut.png"
                im = clean(Image.open(f).convert("RGBA"))
                problems += [f"{f.name}: {why}" for why in faults(im)]
                fx, ftop, fw = head(im)
                # Registration on the head: an edit can redraw the whole picture a little larger or
                # smaller and shifted, so each frame is rescaled until its head is the base's width and
                # moved so its head sits where the base's head sits. The frame is drawn from the base
                # shrunk onto a smaller canvas, so the expected ratio is the base side over the drawn
                # base's side; a head more than 20% off it means the head turned or an arm crossed the
                # band, which is the pose itself, so only the expected ratio is applied then.
                expect = base.width / (im.width * REF_FILL)
                k = hw / fw if 0.8 < (hw / fw) / expect < 1.25 else expect
                out = place_head(im, scale * k, fx, ftop, hx * scale, htop * scale, bcx * scale, bfeet * scale)
            out.save(p, "WEBP", quality=82, method=6)
            total += p.stat().st_size
    print(f"{animal}: {total // 1024} KB")
    for line in problems:
        print(f"  RE-ROLL {line}")


def breathe(base: Image.Image, scale: float, bcx: float, bfeet: float, stretch: float) -> Image.Image:
    """The base laid out like every frame, stretched upward from its feet line by `stretch`."""
    w, h = base.size
    small = base.resize((max(1, round(w * scale)), max(1, round(h * scale * (1 + stretch)))), Image.LANCZOS)
    canvas = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    canvas.paste(small, (round(SIZE / 2 - bcx * scale), round(SIZE * FEET - bfeet * scale * (1 + stretch))), small)
    return canvas


def faults(im: Image.Image) -> list[str]:
    """What is wrong with a raw frame that registration cannot fix, so it must be drawn again: the
    body touching the canvas edge (cut off), or a white cut-out remnant over 400 px."""
    a = np.asarray(im.getchannel("A")) > 128
    out = []
    if a[-1].sum() > 20:
        out.append("cut off at the bottom")
    if a[:, 0].sum() > 20 or a[:, -1].sum() > 20 or a[0].sum() > 20:
        out.append("touches a side or the top")
    rgb = np.asarray(im.convert("RGB")).astype(int)
    white = a & (rgb.min(axis=2) > 235)
    if white.sum() > 400:
        from scipy import ndimage

        # A remnant of the white background touches the transparent area directly; white that belongs
        # to the character (Beaker's coat, eye highlights) sits inside its dark outline.
        edge = ndimage.binary_dilation(~a, iterations=2)
        lab, n = ndimage.label(white)
        sizes = np.bincount(lab.ravel())
        touching = np.unique(lab[edge & white])
        if any(sizes[k] > 400 for k in touching if k):
            out.append("white cut-out remnant")
    return out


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


# Overlay loops made in code from one drawn base, so the composition can never change between frames:
# the leaf cluster swings about the top of its vine, the butterfly's wings close and open about its body.
LEAF_SWAY_DEG = (-2.0, -4.0, -6.0, -3.0, 3.0, 0.0)
WING_OPEN = (1.0, 0.72, 0.42, 0.16, 0.42, 0.72, 1.0, 0.88)
# The bark numbers' five steps: how strongly each of "1", "2", "3" is carved (0 = not yet).
CARVING = ((0, 0, 0), (0.35, 0, 0), (0.75, 0, 0), (1, 0.35, 0), (1, 1, 1))
FONT = Path(__file__).parent / "fonts" / "atkinson-bold.woff"


def chosen_base(src: Path) -> Image.Image:
    pick = (src / "chosen.txt").read_text().strip() if (src / "chosen.txt").exists() else "0"
    return clean(Image.open(src / f"base{pick}.cut.png").convert("RGBA"))


def sway(base: Image.Image, deg: float) -> Image.Image:
    """The leaf cluster turned about the top centre of its drawing (where the vine hangs from)."""
    box = base.getchannel("A").point(lambda v: 255 if v > 16 else 0).getbbox()
    pivot = ((box[0] + box[2]) / 2, box[1])
    return base.rotate(deg, resample=Image.BICUBIC, center=pivot)


def flap(base: Image.Image, open_: float) -> Image.Image:
    """The butterfly with its wings closed to `open_` of their width, about the body's centre line."""
    box = base.getchannel("A").point(lambda v: 255 if v > 16 else 0).getbbox()
    cx = (box[0] + box[2]) / 2
    w = max(1, round(base.width * open_))
    squeezed = base.resize((w, base.height), Image.LANCZOS)
    out = Image.new("RGBA", base.size, (0, 0, 0, 0))
    out.paste(squeezed, (round(cx - cx * open_), 0), squeezed)
    return out


def carve(base: Image.Image, strengths: tuple[float, float, float]) -> Image.Image:
    """The stump with the digits 1, 2 and 3 carved into its bark: a dark cut with a pale lower lip,
    each at its own strength, set in code so the numbers are exact and read the same in every frame."""
    from PIL import ImageDraw, ImageFont

    out = base.copy()
    box = base.getchannel("A").point(lambda v: 255 if v > 16 else 0).getbbox()
    w, h = box[2] - box[0], box[3] - box[1]
    size = round(w * 0.2)
    font = ImageFont.truetype(str(FONT), size)
    y = box[1] + round(h * 0.52)
    for k, (digit, strength) in enumerate(zip("123", strengths)):
        if strength <= 0:
            continue
        x = box[0] + round(w * (0.28 + 0.22 * k))
        layer = Image.new("RGBA", base.size, (0, 0, 0, 0))
        d = ImageDraw.Draw(layer)
        d.text((x + 2, y + 3), digit, font=font, fill=(214, 170, 120, round(200 * strength)), anchor="mm")
        d.text((x, y), digit, font=font, fill=(74, 46, 26, round(255 * strength)), anchor="mm")
        out.alpha_composite(layer)
    return out


def feather(im: Image.Image, share: float = 0.04) -> Image.Image:
    """Fade the alpha to nothing over the outer `share` of each edge, so no frame can end in a hard seam."""
    a = np.asarray(im.getchannel("A"), dtype=np.float32)
    h, w = a.shape
    ramp_x = np.clip(np.minimum(np.arange(w), np.arange(w)[::-1]) / max(1, w * share), 0, 1)
    ramp_y = np.clip(np.minimum(np.arange(h), np.arange(h)[::-1]) / max(1, h * share), 0, 1)
    a *= ramp_y[:, None] * ramp_x[None, :]
    out = im.copy()
    out.putalpha(Image.fromarray(a.astype(np.uint8)))
    return out


def pack_overlay(name: str) -> None:
    src = RAW / name / FRAMES
    dest = OUT / "jungle"
    dest.mkdir(parents=True, exist_ok=True)
    count = len(cast.OVERLAYS[name][1])
    if name == "leaves":
        base = chosen_base(src)
        frames = [sway(base, d) for d in LEAF_SWAY_DEG]
    elif name == "butterfly":
        base = chosen_base(src)
        frames = [flap(base, o) for o in WING_OPEN]
    elif name == "barknumbers":
        base = chosen_base(src)
        frames = [carve(base, c) for c in CARVING]
    else:
        frames = [clean(Image.open(src / f"{name}_{i:02d}.cut.png").convert("RGBA")) for i in range(1, count + 1)]
    assert len(frames) == count, f"{name}: {len(frames)} frames, the app plays {count}"
    # One crop for every frame (the union of their drawings plus a margin), so the prop never jumps.
    boxes = [f.getchannel("A").point(lambda v: 255 if v > 16 else 0).getbbox() for f in frames]
    pad = 24
    box = (max(0, min(b[0] for b in boxes) - pad), max(0, min(b[1] for b in boxes) - pad),
           min(frames[0].width, max(b[2] for b in boxes) + pad), min(frames[0].height, max(b[3] for b in boxes) + pad))
    for i, im in enumerate(frames, 1):
        im = feather(im.crop(box))
        im.thumbnail((512, 512), Image.LANCZOS)
        im.save(dest / f"{name}_{i:02d}.webp", "WEBP", quality=82, method=6)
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
