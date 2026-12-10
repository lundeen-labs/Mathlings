"""Spectrogram pictures of the rendered music, drawn with numpy and Pillow (no plotting library needed).

`tile` draws one stem as the child hears it (after the 24 kHz decode and linear upsampling, so any image the
upsampling adds above 12 kHz shows); `contact_sheet` lays every stem of every land out on one PNG so a
builder can look at all of them at once. sox draws the full-size, labelled per-stem PNGs (build.py).
"""

from __future__ import annotations

from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

from dsp import SR

TOP_HZ = 16000  # the picture's top edge: above the 12 kHz line is where upsampling images would appear
FLOOR_DB, CEIL_DB = -110.0, -30.0  # colour range, dB re a full-scale sine per bin

# A dark-to-light sequential map (black, deep blue, purple, orange, pale yellow): no red/green meaning.
_STOPS = np.array([
    [0, 0, 0], [20, 24, 82], [110, 40, 130], [230, 120, 40], [252, 240, 170],
], dtype=float)


def _colour(v: np.ndarray) -> np.ndarray:
    """0..1 -> RGB uint8 through the stops."""
    v = np.clip(v, 0, 1) * (len(_STOPS) - 1)
    i = np.minimum(v.astype(int), len(_STOPS) - 2)
    t = (v - i)[..., None]
    return (_STOPS[i] * (1 - t) + _STOPS[i + 1] * t).astype(np.uint8)


def spectrogram(x: np.ndarray, width: int, height: int) -> np.ndarray:
    """(height, width) dB image of a (frames, channels) 48 kHz signal, 0 Hz at the bottom, TOP_HZ at the top."""
    mono = x.mean(axis=1)
    n_fft = 2048
    win = np.hanning(n_fft)
    hops = np.linspace(0, max(0, len(mono) - n_fft), width).astype(int)
    frames = np.stack([mono[h : h + n_fft] if h + n_fft <= len(mono) else np.pad(mono[h:], (0, h + n_fft - len(mono))) for h in hops])
    spec = np.abs(np.fft.rfft(frames * win, axis=1)) / (win.sum() / 2)
    f = np.fft.rfftfreq(n_fft, 1 / SR)
    rows = np.linspace(0, TOP_HZ, height)
    idx = np.searchsorted(f, rows).clip(0, len(f) - 1)
    img = 20 * np.log10(np.maximum(spec[:, idx], 1e-12))
    return img.T[::-1]


def tile(x: np.ndarray, title: str, width: int = 220, height: int = 100) -> Image.Image:
    """One labelled spectrogram tile. A dotted white line marks 12 kHz (the 24 kHz decode's Nyquist)."""
    img = spectrogram(x, width, height)
    rgb = _colour((img - FLOOR_DB) / (CEIL_DB - FLOOR_DB))
    pic = Image.fromarray(rgb, "RGB")
    canvas = Image.new("RGB", (width, height + 14), (255, 255, 255))
    canvas.paste(pic, (0, 14))
    d = ImageDraw.Draw(canvas)
    d.text((2, 1), title[:36], fill=(0, 0, 0))
    y12 = 14 + int(round((1 - 12000 / TOP_HZ) * (height - 1)))
    for xpix in range(0, width, 4):
        d.point((xpix, y12), fill=(255, 255, 255))
    return canvas


def contact_sheet(rows: list[tuple[str, list[tuple[str, np.ndarray]]]], out: Path, width: int = 220, height: int = 100) -> None:
    """Every stem of every land on one PNG: one row per land, one tile per stem."""
    cols = max(len(stems) for _, stems in rows)
    label_w = 90
    th = height + 14
    sheet = Image.new("RGB", (label_w + cols * (width + 6), 30 + len(rows) * (th + 8)), (255, 255, 255))
    d = ImageDraw.Draw(sheet)
    d.text((4, 6), f"Wonderlings music: spectrograms as heard (24 kHz decode, linear 2x upsample), 0-{TOP_HZ // 1000} kHz, "
                   f"{FLOOR_DB:.0f}..{CEIL_DB:.0f} dB; dotted line = 12 kHz", fill=(0, 0, 0))
    for r, (land, stems) in enumerate(rows):
        y = 30 + r * (th + 8)
        d.text((4, y + th // 2 - 6), land, fill=(0, 0, 0))
        for c, (name, x) in enumerate(stems):
            sheet.paste(tile(x, name, width, height), (label_w + c * (width + 6), y))
    out.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(out)
