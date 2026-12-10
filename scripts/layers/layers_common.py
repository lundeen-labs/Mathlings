"""Shared helpers for the land-layer scripts (dry plate, depth, water mask, preview): where a land's painting
is, how big it is, and where its scratch files go. No GPU here.
"""

from __future__ import annotations  # type hints may name classes before they exist

import json  # reads world/land-maps.json
from pathlib import Path  # file paths

from PIL import Image  # picture I/O and resizing

ROOT = Path(__file__).resolve().parents[2]  # the repo root
LAND_MAPS = ROOT / "world" / "land-maps.json"  # each painted land's painting name, size and stages
RAW_WORLD = Path(r"E:\tmp\sprites-raw\world")  # the full-resolution paintings the art queue rendered
SCRATCH = Path(r"E:\tmp\layers")  # raw candidates and 16-bit depth stay here, never in git


def land_row(land: str) -> dict:
    """The land's row in world/land-maps.json (painting, width, height, stages); KeyError if it has none."""
    return json.loads(LAND_MAPS.read_text(encoding="utf-8"))[land]  # parse the file and pick the land


def size(land: str) -> tuple[int, int]:
    """The painting's size in pixels as the app ships it (width, height)."""
    row = land_row(land)  # the land's row
    return int(row["width"]), int(row["height"])  # e.g. (1664, 928)


def painting(land: str) -> Path:
    """The best source painting: the raw render if it is still on disk, else the shipped map.webp."""
    raw = RAW_WORLD / f"{land_row(land)['painting']}.raw.png"  # e.g. land_waterfall_12.raw.png
    return raw if raw.exists() else ROOT / "public" / "sprites" / "lands" / land / "map.webp"  # fall back to the shipped copy


def public_dir(land: str) -> Path:
    """public/sprites/lands/<land>/, where the shipped layers go."""
    return ROOT / "public" / "sprites" / "lands" / land  # the land's shipped folder


def scratch(land: str) -> Path:
    """E:/tmp/layers/<land>/, created if missing."""
    d = SCRATCH / land  # the land's scratch folder
    d.mkdir(parents=True, exist_ok=True)  # make it (and parents) if needed
    return d  # hand it back


def resize_to(src: Path, dest: Path, wh: tuple[int, int]) -> None:
    """Save `src` resized (Lanczos) to `wh` as `dest`, RGB."""
    Image.open(src).convert("RGB").resize(wh, Image.LANCZOS).save(dest)  # load, resize, write
