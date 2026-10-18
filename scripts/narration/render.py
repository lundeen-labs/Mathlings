"""Render every narration line with Kokoro-82M and pack them into one audio sprite.

Input   scripts/narration/lines.json     (written by export-lines.mjs; each line has its speaker)
        scripts/narration/voices.json    each speaker's Kokoro voice, speed and pitch shift
Output  public/audio/narration.webm      Opus ~32 kbps, mono
        public/audio/narration.mp3       MP3 ~48 kbps, mono
        public/audio/narration.json      id -> [startMs, durationMs]
        public/audio/narration-mouth.json  id -> "B0,D130,..." lip-sync mouth shapes (Rhubarb Lip Sync)

Every animal speaks in its own voice (the Voice Profile column of Tyler's BrainBuddies spec): the
Kokoro voice and speed from voices.json, then a pitch shift in semitones by ffmpeg's rubberband
filter. Each clip is then analysed by Rhubarb Lip Sync (E:/tools/rhubarb, override RHUBARB) with its
script, which writes the mouth shape for every moment of the clip; the app's characters show those
shapes while the clip plays.

Each line is synthesised once into a WAV in a cache directory OUTSIDE the repo,
keyed by the text and the voice settings, so a re-run only renders lines that
changed and an unchanged set re-encodes nothing. Run it with the Kokoro venv
(see scripts/narration/build.mjs): kokoro, soundfile, a CUDA torch, ffmpeg on PATH.

Manifest durations are the clip length plus TAIL_PAD_MS of trailing silence: Howler
stops a sprite clip on a timer, and a stop that lands a few milliseconds early
would otherwise clip the last phoneme. The 150 ms gap between clips absorbs the pad.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import subprocess
import sys
import tempfile
import time
from pathlib import Path

import numpy as np
import soundfile as sf

SAMPLE_RATE = 24_000
GAP_MS = 150
TAIL_PAD_MS = 60
EDGE_KEEP_MS = 20
SILENCE_THRESHOLD = 0.003  # peak amplitude below which an edge counts as silence
WEBM_BITRATE = "32k"
MP3_BITRATE = "48k"
MODEL_REPO = "hexgrad/Kokoro-82M"
LANG_CODE = "a"  # American English


def spoken_form(text: str) -> str:
    """The text as the synthesiser should say it: symbols become words.

    The display text stays the source of the id; only the audio is prepared here.
    """
    out = re.sub(r"(?<=\d) \+ (?=\d)", " plus ", text)
    out = re.sub(r"(?<=\d) - (?=\d)", " minus ", out)
    out = re.sub(r"\s=\s", " equals ", out)
    out = out.replace("\u2014", ",").replace("\u2013", ",")
    return re.sub(r"\s+", " ", out).strip()


def clip_key(text: str, voice: str, speed: float, pitch: float = 0.0) -> str:
    material = json.dumps([MODEL_REPO, LANG_CODE, voice, speed, spoken_form(text)] + ([pitch] if pitch else []))
    return hashlib.sha256(material.encode("utf-8")).hexdigest()[:16]


def load_voices(path: Path) -> dict[str, dict]:
    voices = json.loads(path.read_text(encoding="utf-8"))
    return {k: v for k, v in voices.items() if not k.startswith("_")}


def shift_pitch(path: Path, semitones: float) -> None:
    """Raise or lower the clip's pitch without changing its length (ffmpeg rubberband)."""
    if not semitones:
        return
    ratio = 2 ** (semitones / 12)
    tmp = path.with_name(path.stem + ".pitch.wav")
    subprocess.run(
        ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", str(path), "-af", f"rubberband=pitch={ratio:.5f}",
         "-ar", str(SAMPLE_RATE), "-ac", "1", str(tmp)],
        check=True,
    )
    os.replace(tmp, path)


RHUBARB = Path(os.environ.get("RHUBARB", "E:/tools/rhubarb/Rhubarb-Lip-Sync-1.13.0-Windows/rhubarb.exe"))


def mouth_cues(wav: Path, text: str) -> str:
    """Rhubarb's mouth shapes for one clip, compact: "X0,B30,D110,..." (shape and start in ms)."""
    with tempfile.TemporaryDirectory() as work:
        dialog = Path(work) / "dialog.txt"
        out = Path(work) / "cues.json"
        dialog.write_text(spoken_form(text), encoding="utf-8")
        subprocess.run(
            [str(RHUBARB), "-q", "-f", "json", "--extendedShapes", "X", "-d", str(dialog), "-o", str(out), str(wav)],
            check=True,
        )
        cues = json.loads(out.read_text(encoding="utf-8"))["mouthCues"]
    return ",".join(f"{c['value']}{round(c['start'] * 1000)}" for c in cues)


def all_mouths(lines: list[dict], paths: dict[str, Path], workers: int = 12) -> dict[str, str]:
    """Lip-sync cues for every clip, cached beside each WAV, computed in parallel."""
    from concurrent.futures import ThreadPoolExecutor

    result: dict[str, str] = {}
    pending = []
    for line in lines:
        cache = paths[line["id"]].with_suffix(".mouth.txt")
        if cache.exists():
            result[line["id"]] = cache.read_text(encoding="utf-8")
        else:
            pending.append(line)
    print(f"lip sync: {len(lines)} clips, {len(lines) - len(pending)} cached, {len(pending)} to analyse")

    def work(line: dict) -> tuple[str, str]:
        wav = paths[line["id"]]
        cues = mouth_cues(wav, line["text"])
        wav.with_suffix(".mouth.txt").write_text(cues, encoding="utf-8")
        return line["id"], cues

    started = time.time()
    with ThreadPoolExecutor(max_workers=workers) as pool:
        for index, (line_id, cues) in enumerate(pool.map(work, pending), start=1):
            result[line_id] = cues
            if index % 200 == 0 or index == len(pending):
                print(f"  analysed {index}/{len(pending)} ({time.time() - started:.0f}s elapsed)", flush=True)
    return result


def trim_edges(audio: np.ndarray) -> np.ndarray:
    """Cut leading and trailing near-silence, keeping a short natural edge."""
    loud = np.flatnonzero(np.abs(audio) > SILENCE_THRESHOLD)
    if loud.size == 0:
        return audio
    keep = SAMPLE_RATE * EDGE_KEEP_MS // 1000
    return audio[max(0, loud[0] - keep) : min(audio.size, loud[-1] + 1 + keep)]


def pick_device() -> str:
    import torch

    return "cuda" if torch.cuda.is_available() else "cpu"


def synthesise(lines: list[dict], cache: Path, voices: dict[str, dict]) -> dict[str, Path]:
    """Return id -> WAV path, synthesising only the clips missing from the cache."""
    paths: dict[str, Path] = {}
    pending: list[dict] = []
    for line in lines:
        v = voices[line.get("speaker", "narrator")]
        path = cache / f"{line['id']}_{clip_key(line['text'], v['voice'], v['speed'], v.get('pitch', 0.0))}.wav"
        paths[line["id"]] = path
        if not path.exists():
            pending.append(line)
    print(f"clips: {len(lines)} total, {len(lines) - len(pending)} cached, {len(pending)} to render")
    if not pending:
        return paths

    from kokoro import KPipeline

    device = pick_device()
    print(f"device: {device}")
    pipeline = KPipeline(lang_code=LANG_CODE, repo_id=MODEL_REPO, device=device)
    started = time.time()
    for index, line in enumerate(pending, start=1):
        v = voices[line.get("speaker", "narrator")]
        pieces = [
            np.asarray(audio, dtype=np.float32)
            for _, _, audio in pipeline(spoken_form(line["text"]), voice=v["voice"], speed=v["speed"])
            if audio is not None
        ]
        if not pieces:
            raise RuntimeError(f"Kokoro returned no audio for {line['id']}: {line['text']!r}")
        clip = trim_edges(np.concatenate(pieces))
        # Write atomically so an interrupted run never leaves a truncated clip in the cache.
        partial = paths[line["id"]].with_suffix(".partial.wav")
        sf.write(partial, clip, SAMPLE_RATE, subtype="PCM_16")
        shift_pitch(partial, v.get("pitch", 0.0))
        os.replace(partial, paths[line["id"]])
        if index % 100 == 0 or index == len(pending):
            print(f"  rendered {index}/{len(pending)} ({time.time() - started:.0f}s elapsed)", flush=True)
    return paths


def concat_entry(path: Path) -> str:
    escaped = str(path).replace("\\", "/").replace("'", "'\\''")
    return f"file '{escaped}'"


def pack(lines: list[dict], paths: dict[str, Path], out_dir: Path, work: Path) -> None:
    """Concatenate the clips with silent gaps and encode the sprite twice."""
    gap_samples = SAMPLE_RATE * GAP_MS // 1000
    gap = work / f"gap_{GAP_MS}ms.wav"
    sf.write(gap, np.zeros(gap_samples, dtype=np.float32), SAMPLE_RATE, subtype="PCM_16")

    # Open with a gap too, so the first clip has the same silent margin as the rest.
    manifest: dict[str, list[int]] = {}
    entries: list[str] = [concat_entry(gap)]
    cursor_samples = gap_samples
    for line in lines:
        frames = sf.info(paths[line["id"]]).frames
        manifest[line["id"]] = [
            round(cursor_samples * 1000 / SAMPLE_RATE),
            round(frames * 1000 / SAMPLE_RATE) + TAIL_PAD_MS,
        ]
        entries.append(concat_entry(paths[line["id"]]))
        entries.append(concat_entry(gap))
        cursor_samples += frames + gap_samples

    list_file = work / "concat.txt"
    list_file.write_text("\n".join(entries) + "\n", encoding="utf-8")

    out_dir.mkdir(parents=True, exist_ok=True)
    base = [
        "ffmpeg", "-hide_banner", "-loglevel", "error", "-y",
        "-f", "concat", "-safe", "0", "-i", str(list_file), "-ac", "1",
    ]
    encodings = {
        "narration.webm": ["-c:a", "libopus", "-b:a", WEBM_BITRATE, "-application", "voip"],
        "narration.mp3": ["-c:a", "libmp3lame", "-b:a", MP3_BITRATE, "-ar", str(SAMPLE_RATE)],
    }
    for name, args in encodings.items():
        subprocess.run([*base, *args, str(out_dir / name)], check=True)
    (out_dir / "narration.json").write_text(
        json.dumps(manifest, separators=(",", ":")) + "\n", encoding="utf-8"
    )

    total_s = cursor_samples / SAMPLE_RATE
    print(f"lines: {len(lines)}  duration: {total_s:.1f}s ({total_s / 3600:.2f} h)")
    for name in (*encodings, "narration.json"):
        print(f"  {name}: {(out_dir / name).stat().st_size / 1_048_576:.2f} MiB")


def main() -> int:
    root = Path(__file__).resolve().parents[2]
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--lines", type=Path, default=root / "scripts/narration/lines.json")
    parser.add_argument("--out", type=Path, default=root / "public/audio")
    parser.add_argument(
        "--cache",
        type=Path,
        default=Path(os.environ.get("NARRATION_CACHE", "E:/tools/kokoro-cache")),
        help="clip cache, kept outside the repo (env NARRATION_CACHE)",
    )
    parser.add_argument("--voices", type=Path, default=root / "scripts/narration/voices.json")
    args = parser.parse_args()

    lines = json.loads(args.lines.read_text(encoding="utf-8"))["lines"]
    voices = load_voices(args.voices)
    missing = sorted({line.get("speaker", "narrator") for line in lines} - set(voices))
    if missing:
        raise SystemExit("voices.json has no voice for: " + ", ".join(missing))
    args.cache.mkdir(parents=True, exist_ok=True)
    paths = synthesise(lines, args.cache, voices)
    mouths = all_mouths(lines, paths)
    args.out.mkdir(parents=True, exist_ok=True)
    (args.out / "narration-mouth.json").write_text(json.dumps(mouths, separators=(",", ":")) + "\n", encoding="utf-8")

    # Skip the encode when the clip set, order and settings are unchanged.
    signature = hashlib.sha256(
        json.dumps(
            [[line["id"], paths[line["id"]].name] for line in lines]
            + ["leading-gap", GAP_MS, TAIL_PAD_MS, WEBM_BITRATE, MP3_BITRATE]
        ).encode()
    ).hexdigest()
    stamp = args.cache / "sprite.signature"
    outputs = [args.out / name for name in ("narration.webm", "narration.mp3", "narration.json")]
    if stamp.exists() and stamp.read_text() == signature and all(p.exists() for p in outputs):
        print("sprite is up to date; nothing to encode")
        return 0

    with tempfile.TemporaryDirectory(dir=args.cache) as work:
        pack(lines, paths, args.out, Path(work))
    stamp.write_text(signature)
    return 0


if __name__ == "__main__":
    sys.exit(main())
