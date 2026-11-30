"""Encode a finished stem into the two shipped formats and name the files by their content.

Opus in WebM for the web and Android, AAC-LC in M4A for iOS and older Safari (spec 3.3). Bed, motif and area
motifs are mono files: the engine keeps them mono in memory anyway (critique H2), and a mono file decodes into
half the memory and needs about half the bits. Ambience and cues stay stereo.

Reproducible bytes (critique M13): `-fflags +bitexact -flags:a +bitexact -map_metadata -1` keep encoder
versions, creation times and random track ids out of the containers, so the same samples always give the
same file and the same content hash. build.py checks it by encoding twice.
"""

from __future__ import annotations

import hashlib
import subprocess
from pathlib import Path

import numpy as np

from dsp import SR, to_f32_bytes

# Bitrates (kbps) per stem kind and encoding. Mono stems need fewer bits for the same quality.
BITRATES: dict[str, dict[str, int]] = {
    "bed": {"webm": 24, "m4a": 48},  # mono
    "motif": {"webm": 24, "m4a": 48},  # mono
    "area": {"webm": 20, "m4a": 40},  # mono
    "ambience": {"webm": 24, "m4a": 48},  # stereo
    "cue": {"webm": 40, "m4a": 64},  # stereo
}

BITEXACT = ["-fflags", "+bitexact", "-flags:a", "+bitexact", "-map_metadata", "-1", "-map_chapters", "-1"]


def ffmpeg_version() -> str:
    out = subprocess.run(["ffmpeg", "-version"], capture_output=True, text=True, check=True).stdout
    return out.splitlines()[0]


# Opus's top band edge per stem kind. Ambience is cut at 6.5 kHz before encoding, so wideband (8 kHz) holds
# all of it. Music keeps 12 kHz.
OPUS_CUTOFF_HZ = {"ambience": 8000}
# Opus runs CELT-only (`-application lowdelay`): in "audio" mode at 24 kbps it switched between its hybrid and
# CELT modes half-way through the savanna and polar ambiences, changing their bandwidth and filling a quiet band
# with noise for part of the loop (seen on the spectrograms; 3-4 dB of level drift per band). CELT-only kept
# every ambience within 0.5 dB and every bed at least as steady, at the same size.
# Ambience is also constant bitrate: a steady texture gets steady bits (opus_vbr "off").
OPUS_VBR = {"ambience": "off"}


def _encode(x: np.ndarray, out: Path, encoding: str, kbps: int, opus_vbr: str = "on", kind: str = "") -> None:
    channels = x.shape[1]
    base = ["ffmpeg", "-nostdin", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", str(channels), "-i", "pipe:0"]
    if encoding == "webm":
        # cutoff 12 kHz: the engine decodes at 24 kHz, so bits above 12 kHz would be thrown away anyway.
        codec = ["-c:a", "libopus", "-b:a", f"{kbps}k", "-vbr", opus_vbr, "-compression_level", "10",
                 "-application", "lowdelay", "-frame_duration", "20", "-cutoff", str(OPUS_CUTOFF_HZ.get(kind, 12000)), "-f", "webm"]
    elif encoding == "m4a":
        codec = ["-c:a", "aac", "-b:a", f"{kbps}k", "-cutoff", "12000", "-movflags", "+faststart", "-f", "ipod"]
    else:
        raise ValueError(encoding)
    res = subprocess.run(base + codec + BITEXACT + [str(out)], input=to_f32_bytes(x), capture_output=True)
    if res.returncode != 0:
        raise RuntimeError(f"ffmpeg {encoding} failed: {res.stderr.decode()[-400:]}")


def sha256_file(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def encode_stem(x: np.ndarray, land_dir: Path, stem: str, kind: str, scratch: Path,
                gains_db: dict[str, float] | None = None) -> dict:
    """Encode `x` (frames, 1 or 2) both ways into `land_dir` as `<stem>.<hash8>.<ext>`, removing older renders of
    the same stem. `gains_db` pre-gains one encoding's input (build.py measures each decoded file and makes up
    a codec's loudness loss: Opus drops about 1.5 dB on noise-like ambience). Returns {encoding: {path, bytes,
    sha256}} with paths relative to public/."""
    land_dir.mkdir(parents=True, exist_ok=True)
    out = {}
    for encoding in ("webm", "m4a"):
        tmp = scratch / f"{stem}.{encoding}"
        g = 10 ** ((gains_db or {}).get(encoding, 0.0) / 20)
        _encode(x * g, tmp, encoding, BITRATES[kind][encoding], OPUS_VBR.get(kind, "on"), kind)
        digest = sha256_file(tmp)
        for old in land_dir.glob(f"{stem}.*.{encoding}"):
            old.unlink()
        final = land_dir / f"{stem}.{digest[:8]}.{encoding}"
        final.write_bytes(tmp.read_bytes())
        tmp.unlink()
        rel = final.relative_to(land_dir.parents[2]).as_posix()  # public/ is three levels up: public/audio/music/<land>
        out[encoding] = {"path": rel, "bytes": final.stat().st_size, "sha256": digest}
    return out


def reencode_matches(x: np.ndarray, files: dict, kind: str, scratch: Path, gains_db: dict[str, float] | None = None) -> bool:
    """True when encoding the same samples again gives byte-identical files (the build is reproducible)."""
    for encoding, info in files.items():
        tmp = scratch / f"again.{encoding}"
        g = 10 ** ((gains_db or {}).get(encoding, 0.0) / 20)
        _encode(x * g, tmp, encoding, BITRATES[kind][encoding], OPUS_VBR.get(kind, "on"), kind)
        same = sha256_file(tmp) == info["sha256"]
        tmp.unlink()
        if not same:
            return False
    return True
