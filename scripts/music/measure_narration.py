"""Measure the shipped narration sprite and write audio/narrationLevels.json (critique M1).

    python3 scripts/music/measure_narration.py public/audio/narration.webm

The music's mix (audio/mixMath.ts, the voice-first invariant) needs the narration's real level, not the
-18 LUFS target: render.py normalises each clip to -18 LUFS before toon.py, and toon.py's cartoon pass keeps
the peak, not the loudness. The sprite binaries are gitignored (87-124 MB), so this runs on the machine that
rendered them (`npm run narration:build`), and the JSON it writes is committed.

What it writes: every clip's integrated loudness (BS.1770, the same meter as the music), grouped by speaker
(scripts/narration/lines.json), the 10th percentile per speaker (the quiet end of each voice), and
`narrationLufs` = the lowest of those percentiles: the worst case the invariant has to hold for. The
device-voice fallback cannot be measured offline (each phone's own voice); it keeps the engine's extra duck.
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

from dsp import SR, loudness, read_audio  # noqa: E402

REPO = HERE.parents[1]
SPRITE_MAP = REPO / "public" / "audio" / "narration.json"  # clip id -> [start ms, length ms]
LINES = REPO / "scripts" / "narration" / "lines.json"  # clip id -> speaker
OUT = REPO / "audio" / "narrationLevels.json"
DEVICE_VOICE_EXTRA_DUCK_DB = 4  # the phone's own voice: unknown level, so ducked deeper (audio/mixMath.ts)


def clip_levels(sprite: np.ndarray, sprite_map: dict, speakers: dict) -> dict[str, list[float]]:
    """Integrated loudness of every clip at least 0.4 s long, by speaker."""
    out: dict[str, list[float]] = {}
    for clip, (start_ms, length_ms) in sprite_map.items():
        if clip.startswith("__") or length_ms < 400:
            continue
        a = int(start_ms * SR / 1000)
        b = min(sprite.shape[0], a + int(length_ms * SR / 1000))
        x = sprite[a:b]
        if x.shape[0] < int(0.4 * SR):
            continue
        lufs = loudness(x, periodic=False)["lufs"]
        if np.isfinite(lufs):
            out.setdefault(speakers.get(clip, "unknown"), []).append(float(lufs))
    return out


def summarise(levels: dict[str, list[float]]) -> dict:
    """The JSON audio/mixMath.ts reads: per-speaker p10/median and the worst p10 as narrationLufs."""
    per = {
        s: {"clips": len(v), "p10": round(float(np.percentile(v, 10)), 2), "median": round(float(np.median(v)), 2)}
        for s, v in sorted(levels.items())
    }
    worst = min(p["p10"] for p in per.values())
    return {
        "status": "measured",
        "narrationLufs": worst,
        "targetLufs": -18,
        "deviceVoiceExtraDuckDb": DEVICE_VOICE_EXTRA_DUCK_DB,
        "reason": "Measured by scripts/music/measure_narration.py: narrationLufs is the lowest per-speaker 10th "
        "percentile of the shipped sprite's clips (BS.1770 integrated). The device voice is not measurable offline.",
        "perSpeaker": per,
    }


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("sprite", type=Path, help="the rendered sprite (narration.webm or narration.mp3)")
    ap.add_argument("--out", type=Path, default=OUT)
    args = ap.parse_args(argv)
    if not args.sprite.exists():
        print(f"[narration-levels] {args.sprite} not found (the sprite is gitignored: run npm run narration:build)", file=sys.stderr)
        return 1
    sprite_map = json.loads(SPRITE_MAP.read_text(encoding="utf-8"))
    speakers = {line["id"]: line["speaker"] for line in json.loads(LINES.read_text(encoding="utf-8"))["lines"]}
    levels = clip_levels(read_audio(args.sprite, SR, 2), sprite_map, speakers)
    if not levels:
        print("[narration-levels] no clips measured", file=sys.stderr)
        return 1
    data = summarise(levels)
    args.out.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
    print(f"[narration-levels] {sum(p['clips'] for p in data['perSpeaker'].values())} clips, worst p10 {data['narrationLufs']} LUFS -> {args.out}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
