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


# ---- Chatterbox engine (2026-11-01: natural voices, Tyler "the voice still sounds kind of robotish") ----------
# Each speaker is cloned from a short reference clip of a real person (LibriTTS-R, CC BY 4.0, picked by natural pitch
# to fit the animal's voice profile, see E:/tools/chatterbox-voices/credits.json), so no pitch shifting is needed.
# Emotion follows what the line is for: praise and story moments are over the top (Tyler: "overexaggerate
# accomplishments and correct answers"), questions are warm, hints and corrections stay calm.
EMOTION = {  # line kind -> (exaggeration, cfg_weight); Chatterbox README: higher exaggeration = more expressive
    "praise": (1.3, 0.3),  # correct answers: over the top
    "story": (1.3, 0.3),  # accomplishments and mastery moments: over the top
    "ask": (0.6, 0.5),  # the question: warm and clear
    "reread": (0.6, 0.5),  # Echo repeating the question: warm and clear
    "hint": (0.5, 0.5),  # hints: calm, so a miss never sounds loud
    "correction": (0.5, 0.5),  # misconception corrections: calm
}
TARGET_LUFS = -18.0  # integrated loudness of every clip (AES TD1008 speech target; docs/curriculum/research-voice.json)
PEAK_CEILING = 10 ** (-1.5 / 20)  # sample peak ceiling, -1.5 dBFS, so loudness gain never clips


def emotion_for(line: dict) -> tuple[float, float]:
    """The (exaggeration, cfg_weight) for a line: the most excited of its kinds wins (praise beats hint)."""
    levels = [EMOTION[k] for k in line.get("kinds", []) if k in EMOTION]  # the settings of every kind it has
    return max(levels, key=lambda v: v[0]) if levels else (0.6, 0.5)  # most expressive, or warm by default


def stretch_filter(method: str, tempo: float) -> str | None:
    """The ffmpeg filter that slows speech to `tempo` with pitch kept, or None for no stretch."""
    if tempo == 1.0 or method == "none":  # nothing to do at normal speed
        return None
    if method == "atempo":  # simple overlap-add, like a browser's playbackRate
        return f"atempo={tempo}"
    return f"rubberband=tempo={tempo}:pitchq=quality:transients=smooth:window=standard"  # high-quality stretch, pitch kept


def normalise_loudness(audio: np.ndarray) -> np.ndarray:
    """Scale a clip to TARGET_LUFS, then keep its peaks under PEAK_CEILING (a quieter clip beats a clipped one)."""
    import pyloudnorm as pyln  # ITU-R BS.1770 loudness meter (installed with Chatterbox)

    padded = audio if audio.size >= SAMPLE_RATE // 2 else np.pad(audio, (0, SAMPLE_RATE // 2 - audio.size))  # the meter needs >= 0.4 s
    loudness = pyln.Meter(SAMPLE_RATE).integrated_loudness(padded)  # measured LUFS
    if not np.isfinite(loudness):  # silence: nothing to scale
        return audio
    gained = audio * 10 ** ((TARGET_LUFS - loudness) / 20)  # linear gain to the target
    peak = float(np.max(np.abs(gained))) or 1.0  # loudest sample after gain
    return gained * min(1.0, PEAK_CEILING / peak)  # pull back only if it would pass the ceiling


def chatterbox_key(text: str, speaker: str, ref: Path | None, ex: float, cfg: float, tempo: float, method: str) -> str:
    """Cache key for a Chatterbox clip: changes whenever the text, voice, emotion, speed or loudness target changes."""
    ref_hash = hashlib.sha256(ref.read_bytes()).hexdigest()[:12] if ref else "builtin"  # the reference clip's content
    material = json.dumps(["chatterbox", speaker, ref_hash, ex, cfg, tempo, method, TARGET_LUFS, spoken_form(text)])  # every input
    return hashlib.sha256(material.encode("utf-8")).hexdigest()[:16]  # short and stable


def synthesise_chatterbox(lines: list[dict], cache: Path, ref_dir: Path | None, tempo: float, method: str) -> dict[str, Path]:
    """Return id -> WAV path, rendering with Chatterbox only the clips missing from the cache.

    Inputs: the lines, the clip cache, the folder of per-speaker reference clips (None = Chatterbox's built-in voice),
    the speech tempo to bake in (0.5 = half speed) and the stretch method. Writes one WAV per line, atomically.
    """
    paths: dict[str, Path] = {}  # id -> clip path
    pending: list[dict] = []  # lines still to render
    for line in lines:  # work out every clip's cache name
        speaker = line.get("speaker", "narrator")  # who says it
        ref = (ref_dir / f"{speaker}.wav") if ref_dir else None  # that speaker's reference voice
        ex, cfg = emotion_for(line)  # how excited it is
        path = cache / f"{line['id']}_{chatterbox_key(line['text'], speaker, ref, ex, cfg, tempo, method)}.wav"  # cache file
        paths[line["id"]] = path
        if not path.exists():  # not rendered yet
            pending.append(line)
    print(f"clips: {len(lines)} total, {len(lines) - len(pending)} cached, {len(pending)} to render")  # progress
    if not pending:  # everything cached: nothing to load
        return paths

    import torch  # GPU backend
    from chatterbox.tts import ChatterboxTTS  # Resemble AI, MIT licence

    torch.set_num_threads(int(os.environ.get("NARRATION_TORCH_THREADS", "2")))  # few CPU threads: several workers share the machine
    model = ChatterboxTTS.from_pretrained(device=pick_device())  # load once
    flt = stretch_filter(method, tempo)  # the slow-speech filter, or None
    started = time.time()  # for the rate estimate
    stop_file = cache / f"STOP-{os.environ.get('NARRATION_WORKER_ID', os.getpid())}"  # render_parallel.py creates this to retire this worker between clips
    index = 0  # clips this worker has rendered
    for line in pending:  # walk every missing clip; other workers may be walking the same list
        if stop_file.exists():  # asked to stop: finish cleanly so the GPU load drops
            stop_file.unlink(missing_ok=True)
            print(f"stop requested after {index} clips", flush=True)
            break
        if paths[line["id"]].exists() or not claim_clip(paths[line["id"]]):  # done or taken by another worker
            continue
        index += 1  # this clip is ours
        speaker = line.get("speaker", "narrator")  # who says it
        ref = (ref_dir / f"{speaker}.wav") if ref_dir else None  # their reference voice
        ex, cfg = emotion_for(line)  # their emotion for this line
        kwargs = {"audio_prompt_path": str(ref)} if ref else {}  # clone the reference, or use the built-in voice
        with torch.inference_mode():  # no gradients: faster and lighter
            wav = model.generate(spoken_form(line["text"]), exaggeration=ex, cfg_weight=cfg, **kwargs)  # synthesise
        audio = wav.squeeze(0).cpu().numpy().astype(np.float32)  # to a mono float array
        if model.sr != SAMPLE_RATE:  # match the sprite's rate
            import librosa  # resampler
            audio = librosa.resample(audio, orig_sr=model.sr, target_sr=SAMPLE_RATE)
        audio = trim_edges(audio)  # cut silence at both ends
        partial = paths[line["id"]].with_suffix(".partial.wav")  # write here first so a crash never leaves a bad clip
        sf.write(partial, audio, SAMPLE_RATE, subtype="FLOAT")  # raw render
        if flt:  # bake in the slow speed with pitch kept
            slowed = partial.with_suffix(".slow.wav")  # temporary stretched copy
            subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", str(partial), "-af", flt,
                            "-ar", str(SAMPLE_RATE), "-ac", "1", "-c:a", "pcm_f32le", str(slowed)], check=True)  # stretch
            audio, _ = sf.read(slowed, dtype="float32")  # read it back
            slowed.unlink()  # tidy up
        sf.write(partial, normalise_loudness(audio), SAMPLE_RATE, subtype="PCM_16")  # -18 LUFS, peaks safe, 16-bit
        os.replace(partial, paths[line["id"]])  # publish the finished clip
        paths[line["id"]].with_suffix(".claim").unlink(missing_ok=True)  # release the claim
        if index % 25 == 0:  # report every 25 clips this worker renders
            rate = (time.time() - started) / index  # this worker's seconds per clip
            done = sum(1 for p in paths.values() if p.exists())  # clips finished by every worker
            print(f"  worker rendered {index} ({rate:.1f}s per clip); all workers: {done}/{len(paths)} clips", flush=True)
    return paths


CLAIM_STALE_SECONDS = 600  # a claim older than this belongs to a worker that died; one clip takes well under a minute


def claim_clip(path: Path) -> bool:
    """Claim one clip for this process so parallel workers never render the same line.

    Creates `<clip>.claim` atomically (O_EXCL: exactly one process can create it). A claim older than
    CLAIM_STALE_SECONDS is taken over. Returns True when this process now owns the clip.
    """
    lock = path.with_suffix(".claim")  # the claim marker beside the clip
    for _ in range(2):  # second pass only after removing a stale claim
        try:
            fd = os.open(lock, os.O_CREAT | os.O_EXCL | os.O_WRONLY)  # fails if any worker already holds it
            os.write(fd, str(os.getpid()).encode())  # record who holds it, for debugging
            os.close(fd)
            return True
        except FileExistsError:  # someone holds it: take it over only if they have been silent too long
            try:
                if time.time() - lock.stat().st_mtime <= CLAIM_STALE_SECONDS:  # a live worker's claim
                    return False
                lock.unlink(missing_ok=True)  # a dead worker's claim: drop it and try once more
            except FileNotFoundError:  # released between the two calls: try again
                pass
    return False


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
    parser.add_argument("--engine", choices=["kokoro", "chatterbox"], default="kokoro", help="which TTS renders the clips")  # Kokoro stays available
    parser.add_argument("--ref-dir", type=Path, default=None, help="chatterbox: per-speaker reference WAVs (<speaker>.wav); omit for the built-in voice")
    parser.add_argument("--tempo", type=float, default=1.0, help="chatterbox: speech tempo baked into the clips (0.5 = half speed)")
    parser.add_argument("--stretch", choices=["rubberband", "atempo", "none"], default="rubberband", help="chatterbox: how the tempo is applied")
    parser.add_argument("--synth-only", action="store_true", help="render missing clips into the cache and stop (a render_parallel.py worker)")
    args = parser.parse_args()

    lines = json.loads(args.lines.read_text(encoding="utf-8"))["lines"]
    voices = load_voices(args.voices)
    missing = sorted({line.get("speaker", "narrator") for line in lines} - set(voices))
    if missing:
        raise SystemExit("voices.json has no voice for: " + ", ".join(missing))
    args.cache.mkdir(parents=True, exist_ok=True)
    if args.engine == "chatterbox":  # natural voices with per-line emotion and the slow speed baked in
        if args.ref_dir:  # every speaker needs its reference clip before hours of rendering start
            absent = sorted({line.get("speaker", "narrator") for line in lines if not (args.ref_dir / f"{line.get('speaker', 'narrator')}.wav").exists()})
            if absent:
                raise SystemExit("no reference clip for: " + ", ".join(absent))
        paths = synthesise_chatterbox(lines, args.cache, args.ref_dir, args.tempo, args.stretch)
    else:  # the original Kokoro voices
        paths = synthesise(lines, args.cache, voices)
    if args.synth_only:  # a parallel worker: the supervisor runs lip sync and packing once every clip exists
        return 0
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
