"""Paint the world map past its edges, so the map can fill any screen shape with real jungle.

The painting is set in the middle of a wider (and taller) canvas whose margins start as its mirror
image, and Qwen-Image repaints only the margins (inpainting: a latent noise mask covers the margins
and a feathered band over the painting's edge), at denoise 0.9, so the mirror only lends colour and
layout and the new jungle is not symmetric. The model's output is then trimmed back to its margins:
the original painting is pasted over the middle, feathered in, so every station keeps its exact
place. Renders land in ComfyUI's output; pack one with `pick`.

Usage:
  python scripts/sprites/extend.py paint landscape 3     # 3 seeds, queued ahead of other GPU work
  python scripts/sprites/extend.py pick landscape 1      # -> public/sprites/jungle/map_landscape_wide.webp
"""

import json
import sys
import urllib.request
import uuid
from pathlib import Path

from PIL import Image, ImageFilter

sys.path.insert(0, str(Path(__file__).parent))
import generate  # noqa: E402

OUT = Path(__file__).resolve().parents[2] / "public" / "sprites" / "jungle"
DEST = generate.RAW / "world" / "extend"
# How far each painting is extended beyond its edge, in painting pixels per side (x, y), and the
# size the model draws the whole canvas at (multiples of 16, same shape).
PAD = {"landscape": (576, 144), "portrait": (176, 320)}
MODEL = {"landscape": (2048, 880), "portrait": (1008, 1808)}
FEATHER = 48
DENOISE = 0.9

PROMPT = (
    "A lush tropical jungle seen from above at a slight angle, glossy 2.5D chibi cartoon game background, "
    "bright saturated colours, soft warm sunlight, big rounded leaves, palm trees, ferns, bushes, pink and "
    "red flowers, smooth rocks, sparkling blue water, clean outlines. No animals, no people, no text."
)


def source(art: str) -> Image.Image:
    """The painting as chosen (moved out of the app once its wide version shipped)."""
    return Image.open(DEST / f"map_{art}.webp").convert("RGB")


def canvas(art: str) -> Image.Image:
    """The painting in the middle, its margins filled with its own mirror image (reflect padding)."""
    import numpy as np

    px, py = PAD[art]
    a = np.asarray(source(art))
    return Image.fromarray(np.pad(a, ((py, py), (px, px), (0, 0)), mode="reflect"))


def margin_mask(art: str) -> Image.Image:
    """White where the model may paint: the margins and a band reaching FEATHER*2 into the painting."""
    im = source(art)
    px, py = PAD[art]
    m = Image.new("L", (im.width + 2 * px, im.height + 2 * py), 255)
    m.paste(0, (px + 2 * FEATHER, py + 2 * FEATHER, px + im.width - 2 * FEATHER, py + im.height - 2 * FEATHER))
    return m.filter(ImageFilter.GaussianBlur(FEATHER / 2))


def paint(art: str, seeds: int) -> None:
    DEST.mkdir(parents=True, exist_ok=True)
    w, h = MODEL[art]
    canvas(art).save(generate.COMFY_IN / f"extend_{art}.png")
    margin_mask(art).convert("RGB").save(generate.COMFY_IN / f"extend_{art}_mask.png")
    for seed in range(1, seeds + 1):
        g = generate.loaders(edit=False)
        g["img"] = {"class_type": "LoadImage", "inputs": {"image": f"extend_{art}.png"}}
        g["small"] = {"class_type": "ImageScale", "inputs": {"image": ["img", 0], "upscale_method": "lanczos", "width": w, "height": h, "crop": "disabled"}}
        g["mimg"] = {"class_type": "LoadImage", "inputs": {"image": f"extend_{art}_mask.png"}}
        g["msmall"] = {"class_type": "ImageScale", "inputs": {"image": ["mimg", 0], "upscale_method": "bilinear", "width": w, "height": h, "crop": "disabled"}}
        g["mask"] = {"class_type": "ImageToMask", "inputs": {"image": ["msmall", 0], "channel": "red"}}
        g["enc"] = {"class_type": "VAEEncode", "inputs": {"pixels": ["small", 0], "vae": ["vae", 0]}}
        g["lat"] = {"class_type": "SetLatentNoiseMask", "inputs": {"samples": ["enc", 0], "mask": ["mask", 0]}}
        g["pos"] = {"class_type": "CLIPTextEncode", "inputs": {"clip": ["clip", 0], "text": PROMPT}}
        g["neg"] = {"class_type": "CLIPTextEncode", "inputs": {"clip": ["clip", 0], "text": generate.NEG + ", symmetry, mirrored"}}
        g["ks"] = {"class_type": "KSampler", "inputs": {"model": ["msa", 0], "positive": ["pos", 0], "negative": ["neg", 0],
                   "latent_image": ["lat", 0], "seed": 9100 + seed, "steps": 6, "cfg": 1.0, "sampler_name": "euler",
                   "scheduler": "simple", "denoise": DENOISE}}
        g = generate.tail(g, f"extend_{art}_{seed}", cutout=False)
        g.pop("bgm", None)
        body = json.dumps({"prompt": g, "client_id": str(uuid.uuid4()), "front": True}).encode()
        urllib.request.urlopen(urllib.request.Request(f"{generate.HOST}/prompt", body, {"Content-Type": "application/json"}))
        print(f"queued {art} seed {seed}")


def pick(art: str, seed: int) -> None:
    files = sorted(generate.COMFY_OUT.glob(f"extend_{art}_{seed}_raw_*.png"), key=lambda f: f.stat().st_mtime)
    if not files:
        raise SystemExit(f"no render for {art} seed {seed} yet")
    base = canvas(art)
    wide = Image.open(files[-1]).convert("RGB").resize(base.size, Image.LANCZOS)
    im = source(art)
    px, py = PAD[art]
    # Feathered mask: the original painting, fading into the new margins over FEATHER pixels.
    mask = Image.new("L", base.size, 0)
    mask.paste(255, (px + FEATHER, py + FEATHER, px + im.width - FEATHER, py + im.height - FEATHER))
    mask = mask.filter(ImageFilter.GaussianBlur(FEATHER / 2))
    layer = wide.copy()
    layer.paste(im, (px, py))
    out = Image.composite(layer, wide, mask)
    dest = OUT / f"map_{art}_wide.webp"
    out.save(dest, "WEBP", quality=80, method=6)
    print(f"{dest.name}: {out.size}, {dest.stat().st_size // 1024} KB")


if __name__ == "__main__":
    what, art, n = sys.argv[1], sys.argv[2], int(sys.argv[3])
    {"paint": paint, "pick": pick}[what](art, n)
