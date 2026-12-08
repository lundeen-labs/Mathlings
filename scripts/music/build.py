"""Build every land's music: compose, render, mix, measure, encode, verify, write the manifest and the report.

    python3 scripts/music/build.py               # every land (4 at a time)
    python3 scripts/music/build.py --land reef   # one land; the others keep their files and entries

Offline: no network, only FluidSynth 2.3.4, the FluidR3_GM soundfont (MIT), ffmpeg and numpy. The steps and
the reasons are in scripts/music/PIPELINE.md; the targets are docs/plans/specs/audio-music-sfx.md section 4.3
with the critique's changes (measure.THRESHOLDS). Every build is reproducible: same sheets and tools, same bytes.

Outputs:
  public/audio/music/<land>/<stem>.<hash8>.<webm|m4a>   the shipped files
  public/audio/music/manifest.json                      what the engine reads (audio/musicManifest.ts)
  scripts/music/report.json                             every measurement, per land and stem (not shipped)
  scripts/music/out/                                    (gitignored) WAVs, loop auditions, spectrograms,
                                                        contact-sheet.png, MIDI
"""

from __future__ import annotations

import argparse
import datetime as dt
import hashlib
import json
import os
import sys
import tempfile
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

from ambience import make_ambience  # noqa: E402
from compose import TPS, Grid, compose_land, load_sheet  # noqa: E402
from dsp import (  # noqa: E402
    SR,
    _block_powers,
    _lufs,
    apply_response,
    freqs,
    highpass,
    k_weight,
    loudness,
    loudness_kw,
    lowpass,
    read_audio,
    true_peak_db,
    write_wav16,
)
from encode import BITRATES, encode_stem, ffmpeg_version, reencode_matches  # noqa: E402
from measure import (  # noqa: E402
    DECODE_RATE,
    THRESHOLDS,
    band_share,
    codec_drift_db,
    cue_loudness,
    dual,
    fricative_snr_db,
    image_db,
    linear_upsample2,
    longest_silence,
    periodic_resample,
    peak_and_clip,
    seam_metrics,
    tick_runs,
)
from render import FLUIDSYNTH_VERSION, SOUNDFONT_SHA256, fluidsynth_version, render_part, soundfont_sha256  # noqa: E402

REPO = HERE.parents[1]
PUBLIC = REPO / "public"
MUSIC = PUBLIC / "audio" / "music"
OUT = HERE / "out"
MARGIN = 24000  # 0.5 s of the loop's own wrap-around either side of every loop in its file
LANDS = ["world", "jungle", "reef", "sky", "desert", "mountains", "savanna", "polar", "space",
         "waterfall", "orchard", "town", "grove", "canyon", "wetlands"]
# Every stem is low-passed before encoding, so nothing sits near the 12 kHz edge of the engine's 24 kHz decode
# and linear upsampling adds no audible images (critique M6). The cut-off is the highest of these that keeps the
# simulated images (24 kHz decode, 2x linear upsampling) IMAGE_MARGIN_DB under the gate: bright stems
# (glockenspiel, celesta, banjo) step down, soft ones keep 9 kHz.
SOURCE_LOWPASS_STEPS_HZ = (9000, 8000, 7000, 6000, 5000)
SOURCE_LOWPASS_ORDER = 16  # zero-phase, so steepness costs no phase; -40 dB by 12 kHz from a 9 kHz cut-off
IMAGE_MARGIN_DB = 2.0  # the codec adds a little of its own above the cut-off
AMBIENCE_LOWPASS_HZ = 6500  # ambience is noisy and wide-band: keep its upsampling images above 17 kHz
BED_HIGHPASS_HZ = 140  # every bed: less low-frequency masking of speech (critique M12)
CUE_HIGHPASS_HZ = 25  # every cue: a DC block (the reverb left an infrasonic swell that AAC kept and Opus removed)
CUE_FADE = 0.25  # seconds of fade at a cue's end
NARRATION_LEVELS = REPO / "audio" / "narrationLevels.json"
ACTIVITY_TRIM_DB = -6.0  # spec 1.1: the activity trim, the only attenuation assumed for the fricative check
CREDITS = [
    "Music composed for Wonderlings and played on the Fluid R3 GM SoundFont by Frank Wen (MIT licence), "
    "rendered with FluidSynth 2.3.4.",
    "Nature sounds synthesized for Wonderlings.",
]


class BuildError(Exception):
    pass


# --------------------------------------------------------------------------------------------- hashing

def pipeline_sources() -> list[Path]:
    """The files the rendered audio depends on: every sheet and every pipeline module (tests excluded)."""
    files = sorted((HERE / "sheets").glob("*.json")) + sorted(p for p in HERE.glob("*.py") if not p.name.startswith("test_"))
    return files


def sheets_hash() -> str:
    """SHA-256 over each source's repo-relative path and its text with line endings made LF (critique M13: a
    Windows CRLF checkout hashes the same). audio/musicManifest.test.ts computes the same thing."""
    h = hashlib.sha256()
    for p in pipeline_sources():
        h.update(p.relative_to(REPO).as_posix().encode() + b"\n")
        h.update(p.read_bytes().replace(b"\r\n", b"\n"))
        h.update(b"\n")
    return h.hexdigest()


# --------------------------------------------------------------------------------------------- mixing

def mono(x: np.ndarray) -> np.ndarray:
    return x.mean(axis=1, keepdims=True)


def lufs_of(x: np.ndarray, periodic: bool = True) -> float:
    return loudness(dual(x), periodic)["lufs"]


def echo(x: np.ndarray, delay_frames: int, repeats: int, decay_db: float) -> np.ndarray:
    """A circular echo: the loop plus `repeats` delayed copies, each decay_db quieter (a periodic signal's steady state)."""
    out = x.copy()
    g = 1.0
    for k in range(1, repeats + 1):
        g *= 10 ** (decay_db / 20)
        out += g * np.roll(x, k * delay_frames, axis=0)
    return out


def stem_filters(x: np.ndarray, periodic: bool, bed: bool, lowpass_hz: float | None, order: int = 4,
                 source_hz: float = SOURCE_LOWPASS_STEPS_HZ[0], highpass_hz: float | None = None) -> np.ndarray:
    """Zero-phase filtering of a stem: the bed's high-pass, a cue's DC block, a land's own low-pass, the source low-pass."""
    pad = 0 if periodic else SR
    y = np.concatenate([x, np.zeros((pad, x.shape[1]))]) if pad else x
    f = freqs(y.shape[0])
    resp = lowpass(f, source_hz, SOURCE_LOWPASS_ORDER)
    if bed:
        resp = resp * highpass(f, BED_HIGHPASS_HZ, 2)
    if highpass_hz:
        resp = resp * highpass(f, highpass_hz, 4)
    if lowpass_hz:
        resp = resp * lowpass(f, lowpass_hz, order)
    out = apply_response(y, resp)
    return out[: x.shape[0]] if pad else out


def heard_image_db(x: np.ndarray) -> float:
    """The 12-17 kHz images of a stem as the engine plays it: decoded at 24 kHz, upsampled linearly to 48 kHz."""
    return image_db(linear_upsample2(periodic_resample(x, DECODE_RATE)))


def image_safe(x: np.ndarray, periodic: bool, bed: bool, lowpass_hz: float | None, order: int = 4,
               highpass_hz: float | None = None) -> tuple[np.ndarray, int]:
    """stem_filters at the highest source cut-off whose heard images stay IMAGE_MARGIN_DB under the gate."""
    target = THRESHOLDS["imageDb"] - IMAGE_MARGIN_DB
    for hz in SOURCE_LOWPASS_STEPS_HZ:
        y = stem_filters(x, periodic, bed, lowpass_hz, order, hz, highpass_hz)
        if heard_image_db(y) <= target:
            return y, hz
    return y, SOURCE_LOWPASS_STEPS_HZ[-1]


def mix_parts(sheet: dict, stem, rendered: list[np.ndarray], make_mono: bool, grid: Grid) -> tuple[np.ndarray, list[dict]]:
    """Sum a stem's rendered parts at their sheet levels (dB relative to each other, by measured loudness)."""
    total = np.zeros((rendered[0].shape[0], 1 if make_mono else 2))
    notes = []
    for part, x in zip(stem.parts, rendered, strict=True):
        if part.echo:  # beats of the sheet's tempo (6/8 counts dotted quarters)
            beat = 60.0 / sheet["bpm"]
            x = echo(x, int(round(part.echo["beats"] * beat * SR)), part.echo.get("repeats", 2), part.echo.get("decayDb", -6.0))
        y = mono(x) if make_mono else x
        measured = lufs_of(y, periodic=True) if stem.loop else cue_loudness(y)["lufs"]
        if not np.isfinite(measured):
            raise BuildError(f"{sheet['land']}/{stem.name}/{part.name}: silent")
        gain_db = (part.level - 20.0) - measured  # every part lands at (its level - 20) LUFS before the stem gain
        total = total + y * 10 ** (gain_db / 20)
        notes.append({"part": part.name, "program": part.program, "drum": part.drum, "levelDb": part.level, "rawLufs": round(measured, 2)})
    return total, notes


def scale_to(x: np.ndarray, target: float, measure) -> tuple[np.ndarray, float]:
    """x scaled so measure(x) == target (loudness is linear in gain, so one step is exact)."""
    now = measure(x)
    g = 10 ** ((target - now) / 20)
    return x * g, 20 * np.log10(g)


def tiled(area: np.ndarray, frames: int) -> np.ndarray:
    """An area loop repeated to the bed's length (the bed's loop is a whole number of area loops)."""
    if frames % area.shape[0]:
        raise BuildError("an area loop does not divide the bed's loop")
    return np.tile(area, (frames // area.shape[0], 1))


def area_gain(bed: np.ndarray, area: np.ndarray, target: float) -> float:
    """The area motif's gain so that bed + area hits `target` LUFS (bisection: the sum is not linear in it)."""
    kb = k_weight(dual(bed), True)
    ka = k_weight(dual(tiled(area, bed.shape[0])), True)
    lo, hi = -60.0, 30.0
    for _ in range(40):
        mid = (lo + hi) / 2
        if loudness_kw(kb + ka * 10 ** (mid / 20), True)["lufs"] > target:
            hi = mid
        else:
            lo = mid
    return 10 ** (((lo + hi) / 2) / 20)


# --------------------------------------------------------------------------------------------- evenness

EVEN_TARGET_LU = THRESHOLDS["momentaryOverIntegratedLu"] - 0.3  # aim a little under the gate
EVEN_ROUNDS = 5  # at most this many softening passes per stem
SOFTEN_STEP = 5  # velocity taken off the notes under the loudest moment, per pass
SOFTEN_MAX = 15  # never more than this off any one note in total


def momentary_peak(x: np.ndarray) -> tuple[float, float]:
    """A periodic signal's loudest 400 ms over its integrated loudness (LU), and where that window starts (s)."""
    kx = k_weight(dual(x), True)
    blocks = _block_powers(kx, int(0.4 * SR), int(0.1 * SR), True)
    crest = float(_lufs(np.array([blocks.max()]))[0]) - loudness_kw(kx, True)["lufs"]
    return crest, int(blocks.argmax()) * 0.1


def soften(stem, at_s: float, loop_s: float, floor: dict) -> int:
    """Take SOFTEN_STEP of velocity off every note sounding in the 400 ms window at `at_s` (within the stem's
    cycle; the note's ring counts for 0.3 s). The fix is in the composition, as the spec asks: no compressor or
    limiter. A note never drops more than SOFTEN_MAX below its composed velocity, nor under 30. Returns how many
    notes changed."""
    t0, t1 = at_s - 0.3, at_s + 0.4
    changed = 0
    for part in stem.parts:
        for note in part.notes:
            a = note.start / TPS
            b = a + note.dur / TPS
            hit = any(a < t1 + k * loop_s and b + 0.3 > t0 + k * loop_s for k in (-1, 0, 1))
            low = max(30, floor[id(note)] - SOFTEN_MAX)
            if hit and note.vel > low:
                note.vel = max(low, note.vel - SOFTEN_STEP)
                changed += 1
        # Keep the composition rule: no velocity jump over 20 between neighbouring notes of a part.
        seq = sorted(part.notes, key=lambda n: n.start)
        for _ in range(3):
            for i in range(1, len(seq)):
                a, b = seq[i - 1], seq[i]
                if a.vel - b.vel > 20:
                    b.vel = a.vel - 20
                elif b.vel - a.vel > 20:
                    a.vel = b.vel - 20
    return changed


def fade_out(x: np.ndarray, seconds: float) -> np.ndarray:
    n = int(seconds * SR)
    out = x.copy()
    out[-n:] *= (0.5 + 0.5 * np.cos(np.pi * np.arange(n) / n))[:, None]
    return out


# --------------------------------------------------------------------------------------------- one land

def with_margins(loop: np.ndarray) -> np.ndarray:
    """The file's content: the loop's last 0.5 s, the loop, its first 0.5 s (the render is cyclic, so the
    margins are exactly what plays around the loop points)."""
    return np.concatenate([loop[-MARGIN:], loop, loop[:MARGIN]])


def decoded_level(path: Path, channels: int, frames: int, loop: bool) -> tuple[np.ndarray, dict]:
    """Decode a shipped file at 48 kHz and measure it: the loop's body (integrated) or the cue (momentary)."""
    dec = read_audio(path, SR, channels)
    want = frames + 2 * MARGIN if loop else frames
    if dec.shape[0] < want:
        raise BuildError(f"{path.name}: decoded {dec.shape[0]} < {want} frames")
    dec = dec[:want]
    body = dec[MARGIN : MARGIN + frames] if loop else dec
    return dec, (loudness(dual(body), True) if loop else cue_loudness(body))


def ship_stem(land: str, name: str, x: np.ndarray, pre: dict, loop: bool, period: int, scratch: Path):
    """Encode one finished stem both ways, make up each codec's loudness loss, check the bytes reproduce, and
    measure what ships: loudness, peaks, clipping, the seam after the runtime weld, the upsampling images.
    Returns (files, post-encode measurements, the heard signal for the contact sheet)."""
    kind = "cue" if not loop else ("area" if name.startswith("area_") else name)
    content = with_margins(x) if loop else x
    key = "lufs" if loop else "momentaryMax"

    gains = {"webm": 0.0, "m4a": 0.0}
    used, files = dict(gains), {}
    for _attempt in range(4):
        used = dict(gains)  # the gains the files on disk were encoded with
        files = encode_stem(content, MUSIC / land, name, kind, scratch, used)
        deltas = {}
        for enc in ("webm", "m4a"):
            _dec, ld = decoded_level(PUBLIC / files[enc]["path"], content.shape[1], x.shape[0], loop)
            deltas[enc] = pre[key] - ld[key]
        if all(abs(d) <= 0.2 for d in deltas.values()):
            break
        gains = {enc: float(np.clip(gains[enc] + deltas[enc], -3.0, 3.0)) for enc in gains}
    if not reencode_matches(content, files, kind, scratch, used):
        raise BuildError(f"{land}/{name}: encoding is not reproducible")
    post: dict = {"bytes": {e: files[e]["bytes"] for e in files}, "encodeGainDb": {e: round(g, 2) for e, g in used.items()}}
    heard_out = None
    for enc in ("webm", "m4a"):
        dec, ld = decoded_level(PUBLIC / files[enc]["path"], content.shape[1], x.shape[0], loop)
        pk, clipped = peak_and_clip(dec)
        row = {
            "lufs": round(ld["lufs"], 2), "shortTermMax": round(ld["shortTermMax"], 2),
            "momentaryMax": round(ld["momentaryMax"], 2),
            "truePeakDb": round(true_peak_db(dec, False), 2), "clippedSamples": clipped,
        }
        dec24 = read_audio(PUBLIC / files[enc]["path"], DECODE_RATE, content.shape[1])
        if loop:
            row.update(seam_metrics(dec24, DECODE_RATE, MARGIN, x.shape[0], x, period))
            if kind == "ambience":  # a steady texture: its level should not step as the codec changes its mind
                row["codecDriftDb"] = round(codec_drift_db(dual(dec[MARGIN : MARGIN + x.shape[0]]), dual(x)), 2)
            s0 = round(MARGIN * DECODE_RATE / SR)
            heard = linear_upsample2(dec24[s0 : s0 + round(x.shape[0] * DECODE_RATE / SR)])
        else:
            heard = linear_upsample2(dec24)
        row["imageDb"] = round(image_db(heard), 2)
        row["imageHighDb"] = round(image_db(heard, 17000, SR / 2), 2)
        post[enc] = row
        if enc == "webm":
            heard_out = heard
    return files, post, heard_out


def build_land(land: str) -> tuple[dict, dict, list[tuple[str, np.ndarray]]]:
    """Compose, render, mix, encode and verify one land. Returns (manifest entry, report entry, heard tiles)."""
    sheet, stems = compose_land(land)
    grid = Grid(sheet["meter"], sheet["bpm"])
    reverb = sheet["reverb"]
    land_out = OUT / land
    land_out.mkdir(parents=True, exist_ok=True)
    report: dict = {"stems": {}, "parts": {}}

    # 1-2. Render every part of every stem on its own and mix each stem by measured loudness.
    mixed: dict[str, np.ndarray] = {}
    cycle_diff: dict[str, float] = {}
    by_name = {stem.name: stem for stem in stems}

    def render_stem(stem) -> None:
        rendered, diffs = [], []
        mono_stem = stem.loop  # bed, motif, area motifs are mono; cues stereo
        for part in stem.parts:
            if mono_stem:
                part.pan = 0.0
            x, diff = render_part(part, stem.length_ticks, stem.loop, reverb, f"{land}/{stem.name}/{part.name}")
            rendered.append(x)
            diffs.append(diff)
        y, notes = mix_parts(sheet, stem, rendered, mono_stem, grid)
        report["parts"][stem.name] = notes
        if stem.loop:
            y, hz = image_safe(y, True, stem.name == "bed", sheet.get("bedLowpassHz") if stem.name == "bed" else None)
        else:
            frames = stem.length_ticks * SR // TPS
            y, hz = image_safe(y, False, False, None, highpass_hz=CUE_HIGHPASS_HZ)
            y = fade_out(y[:frames], CUE_FADE)
        report.setdefault("sourceLowpassHz", {})[stem.name] = hz
        mixed[stem.name] = y
        cycle_diff[stem.name] = max(diffs)

    def even_out(name: str, crest_of) -> None:
        """Re-render `name` with the notes under its loudest moment softened until `crest_of()` (the heard mix's
        momentary max over its integrated loudness) is under EVEN_TARGET_LU (spec 4.3: no jump scares)."""
        stem = by_name[name]
        floor = {id(n): n.vel for part in stem.parts for n in part.notes}
        passes = []
        for _ in range(EVEN_ROUNDS):
            crest, at = crest_of()
            if crest <= EVEN_TARGET_LU or not soften(stem, at % (stem.length_ticks / TPS), stem.length_ticks / TPS, floor):
                break
            passes.append(round(crest, 2))
            render_stem(stem)
        if passes:
            report.setdefault("softened", {})[name] = passes

    for stem in stems:
        render_stem(stem)
    even_out("bed", lambda: momentary_peak(mixed["bed"]))

    # 3. Loudness: bed + land motif at -24 LUFS with the sheet's motif-over-bed balance; each area motif so that
    #    bed + area is -24.5; ambience -30; cues at their short-term target.
    over = sheet["mix"].get("motifOverBedDb", 3.0)

    def land_pair() -> np.ndarray:
        b, m = mixed["bed"], mixed["motif"]
        return b + m * 10 ** ((lufs_of(b) + over - lufs_of(m)) / 20)

    even_out("motif", lambda: momentary_peak(land_pair()))
    bed, motif = mixed["bed"], mixed["motif"]
    motif = motif * 10 ** ((lufs_of(bed) + over - lufs_of(motif)) / 20)
    pair_gain = 10 ** ((THRESHOLDS["landMixLufs"] - lufs_of(bed + motif)) / 20)
    bed, motif = bed * pair_gain, motif * pair_gain
    finals: dict[str, np.ndarray] = {"bed": bed, "motif": motif}
    for place in sheet["areas"]:
        name = f"area_{place}"

        def area_mix(name: str = name) -> np.ndarray:
            return bed + tiled(mixed[name] * area_gain(bed, mixed[name], THRESHOLDS["areaMixLufs"]), bed.shape[0])

        even_out(name, lambda area_mix=area_mix: momentary_peak(area_mix()))
        finals[name] = mixed[name] * area_gain(bed, mixed[name], THRESHOLDS["areaMixLufs"])
    amb, amb_notes = make_ambience(sheet, seed=int(hashlib.sha256(f"{land}/ambience".encode()).hexdigest()[:8], 16))
    amb, hz = image_safe(amb, True, False, min(AMBIENCE_LOWPASS_HZ, sheet["ambience"].get("lowpassHz", AMBIENCE_LOWPASS_HZ)), order=12)
    report.setdefault("sourceLowpassHz", {})["ambience"] = hz
    finals["ambience"], _ = scale_to(amb, THRESHOLDS["ambienceLufs"], lambda v: loudness(v, True)["lufs"])
    report["ambienceShaping"] = amb_notes
    for cue in ("celebrate", "reward"):
        finals[cue], _ = scale_to(mixed[cue], THRESHOLDS["cueMomentaryMaxLufs"], lambda v: cue_loudness(v)["momentaryMax"])

    # 4. Pre-encode checks: loudness, peaks, silence, speech band, ticks.
    pre: dict[str, dict] = {}
    for name, x in finals.items():
        loop = name not in ("celebrate", "reward")
        ld = loudness(dual(x), loop) if loop else cue_loudness(x)
        tp = true_peak_db(x, loop)
        pk, clipped = peak_and_clip(x)
        row = {
            "lufs": round(ld["lufs"], 2), "shortTermMax": round(ld["shortTermMax"], 2),
            "momentaryMax": round(ld["momentaryMax"], 2), "lra": round(ld["lra"], 2),
            "truePeakDb": round(tp, 2), "samplePeakDb": round(pk, 2), "clippedSamples": clipped,
            "cycleDiff": cycle_diff.get(name, 0.0) if name != "ambience" else 0.0,
            "tickRuns": tick_runs(x, periodic=loop),
        }
        if loop:
            row["speechBandShare"] = round(band_share(x, 1000, 4000), 4)
            row["longestSilenceSec"] = round(longest_silence(x, True), 2)
            row["seconds"] = x.shape[0] / SR
        pre[name] = row
    for label, x in [("landMix", bed + motif)] + [(f"areaMix_{p}", bed + tiled(finals[f"area_{p}"], bed.shape[0])) for p in sheet["areas"]]:
        ld = loudness(dual(x), True)
        pre[label] = {"lufs": round(ld["lufs"], 2), "momentaryMax": round(ld["momentaryMax"], 2),
                      "shortTermMax": round(ld["shortTermMax"], 2), "lra": round(ld["lra"], 2),
                      "truePeakDb": round(true_peak_db(dual(x), True), 2)}

    # 5. Write WAVs (auditions, spectrograms), encode, then decode and verify what ships.
    entry_loops: dict[str, dict] = {}
    heard_loops: dict[str, np.ndarray] = {}
    with tempfile.TemporaryDirectory() as scratch:
        scratch_dir = Path(scratch)
        for name, x in finals.items():
            loop = name not in ("celebrate", "reward")
            write_wav16(land_out / f"{name}.wav", dual(x) if x.shape[1] == 1 else x)
            if loop:
                write_wav16(land_out / f"{name}.audition.wav", dual(np.concatenate([x, x, x])))
            period = (grid.tick(grid.steps_per_bar) * SR // TPS) if name != "ambience" else SR
            files, post, heard = ship_stem(land, name, x, pre[name], loop, period, scratch_dir)
            heard_loops[name] = heard
            report["stems"][name] = {**pre[name], "post": post}
            if loop:
                entry_loops[name] = {
                    "files": files, "channels": int(x.shape[1]),
                    "fileFrames": int(x.shape[0] + 2 * MARGIN), "loopStartFrame": MARGIN, "loopFrames": int(x.shape[0]),
                    "lufs": pre[name]["lufs"], "truePeakDb": max(post["webm"]["truePeakDb"], post["m4a"]["truePeakDb"]),
                    "lra": pre[name]["lra"],
                }
            else:
                entry_loops[name] = {
                    "files": files, "channels": 2, "frames": int(x.shape[0]),
                    "shortTermMaxLufs": pre[name]["shortTermMax"], "momentaryMaxLufs": pre[name]["momentaryMax"],
                    "truePeakDb": max(post["webm"]["truePeakDb"], post["m4a"]["truePeakDb"]),
                }
    report["mixes"] = {k: v for k, v in pre.items() if k == "landMix" or k.startswith("areaMix_")}
    # The reading lands' ambience against speech's fricative band (critique H5).
    if sheet["activityProfile"] == "quiet":
        narr = json.loads(NARRATION_LEVELS.read_text(encoding="utf-8"))["narrationLufs"]
        report["fricativeSnrDb"] = round(fricative_snr_db(finals["ambience"], pre["ambience"]["lufs"], ACTIVITY_TRIM_DB, narr), 2)

    # Heard tiles for the contact sheet: bed, motif, ambience, areas, cues.
    order = ["bed", "motif", "ambience"] + [f"area_{p}" for p in sheet["areas"]] + ["celebrate", "reward"]
    tiles = [(n.replace("area_", ""), heard_loops[n]) for n in order]

    entry = {
        "id": land,
        "tonicMidi": sheet["tonicMidi"],
        "scale": sheet["scale"],
        "scaleName": sheet["scaleName"],
        "meter": sheet["meter"],
        "bpm": sheet["bpm"],
        "loopBars": sheet["loopBars"],
        "areaBars": sheet["areaBars"],
        "activityProfile": sheet["activityProfile"],
        "motifHead": sheet["motif"]["head"],
        "leadProgram": sheet["motif"]["program"],
        "bedCoreProgram": sheet["bedCore"],
        "bed": entry_loops["bed"],
        "motif": entry_loops["motif"],
        "ambience": entry_loops["ambience"],
        "areas": {p: entry_loops[f"area_{p}"] for p in sheet["areas"]},
        "cues": {"celebrate": entry_loops["celebrate"], "reward": entry_loops["reward"]},
        "mixLufs": {
            "land": pre["landMix"]["lufs"],
            "areas": {p: pre[f"areaMix_{p}"]["lufs"] for p in sheet["areas"]},
        },
    }
    return entry, report, tiles


def _build_one(land: str):
    try:
        return land, build_land(land), None
    except Exception as exc:  # report every land's failure, not only the first
        import traceback

        return land, None, f"{exc}\n{traceback.format_exc()}"


# --------------------------------------------------------------------------------------------- checks

def failures_for(land: str, entry: dict, rep: dict) -> list[str]:
    """Every threshold of measure.THRESHOLDS this land breaks (empty = it passes)."""
    t = THRESHOLDS
    bad = []
    for name, s in rep["stems"].items():
        loop = name not in ("celebrate", "reward")
        tag = f"{land}/{name}"
        if s["clippedSamples"]:
            bad.append(f"{tag}: {s['clippedSamples']} clipped samples")
        if s["tickRuns"]:
            bad.append(f"{tag}: {s['tickRuns']} tick-like runs")
        if loop and name != "ambience" and s["cycleDiff"] > t["cycleDiff"]:
            bad.append(f"{tag}: cycle diff {s['cycleDiff']}")
        for enc in ("webm", "m4a"):
            p = s["post"][enc]
            if p["clippedSamples"]:
                bad.append(f"{tag}.{enc}: clipped after decode")
            limit = t["loopTruePeakDb"] if loop else t["cueTruePeakDb"]
            if p["truePeakDb"] > limit:
                bad.append(f"{tag}.{enc}: true peak {p['truePeakDb']} > {limit}")
            if loop:
                if abs(p["lufs"] - s["lufs"]) > t["lufsToleranceAfterEncode"]:
                    bad.append(f"{tag}.{enc}: loudness moved {p['lufs'] - s['lufs']:.2f} LU in encoding")
                if p["seamStepRatio"] > t["seamStepRatio"]:
                    bad.append(f"{tag}.{enc}: seam step ratio {p['seamStepRatio']}")
                if p["seamResidualDb"] > t["seamResidualDb"]:
                    bad.append(f"{tag}.{enc}: seam residual {p['seamResidualDb']} dB over the codec's worst")
                # Texture across the wrap against the file playing straight through the same moment.
                if p.get("seamTextureErrDb", 0.0) > p.get("copyTextureErrDb", 0.0) + t["seamRmsDb"]:
                    bad.append(f"{tag}.{enc}: seam RMS {p['seamTextureErrDb']} dB off straight-through playback (copies {p['copyTextureErrDb']})")
                if p.get("seamCentroidErr", 0.0) > p.get("copyCentroidErr", 0.0) + t["seamCentroid"]:
                    bad.append(f"{tag}.{enc}: seam centroid {p['seamCentroidErr']} off straight-through playback (copies {p['copyCentroidErr']})")
            elif abs(p["momentaryMax"] - s["momentaryMax"]) > t["cueTolerance"]:
                bad.append(f"{tag}.{enc}: cue loudness moved in encoding")
            if p["imageDb"] > t["imageDb"]:
                bad.append(f"{tag}.{enc}: upsampling image {p['imageDb']} dB > {t['imageDb']}")
        if name == "ambience":
            for enc in ("webm", "m4a"):
                if s["post"][enc].get("codecDriftDb", 0.0) > t["codecDriftDb"]:
                    bad.append(f"{tag}.{enc}: the codec moved the texture {s['post'][enc]['codecDriftDb']} dB within the loop")
            if abs(s["lufs"] - t["ambienceLufs"]) > t["lufsToleranceBeforeEncode"]:
                bad.append(f"{tag}: {s['lufs']} LUFS")
            if s["speechBandShare"] > t["ambienceSpeechShare"]:
                bad.append(f"{tag}: speech-band share {s['speechBandShare']}")
        if name in ("bed", "ambience"):
            if s["longestSilenceSec"] > t["silenceSec"]:
                bad.append(f"{tag}: {s['longestSilenceSec']} s of silence")
            if s["momentaryMax"] - s["lufs"] > t["momentaryOverIntegratedLu"]:
                bad.append(f"{tag}: momentary max {s['momentaryMax'] - s['lufs']:.1f} LU over integrated")
            if s["lra"] > t["lraLu"]:
                bad.append(f"{tag}: LRA {s['lra']}")
        if name == "bed" and s["speechBandShare"] > t["bedSpeechShare"]:
            bad.append(f"{tag}: speech-band share {s['speechBandShare']}")
        if not loop and abs(s["momentaryMax"] - t["cueMomentaryMaxLufs"]) > t["cueTolerance"]:
            bad.append(f"{tag}: momentary max {s['momentaryMax']} (target {t['cueMomentaryMaxLufs']})")
    for label, m in rep["mixes"].items():
        target = t["landMixLufs"] if label == "landMix" else t["areaMixLufs"]
        if abs(m["lufs"] - target) > t["lufsToleranceBeforeEncode"]:
            bad.append(f"{land}/{label}: {m['lufs']} LUFS (target {target})")
        if m["momentaryMax"] - m["lufs"] > t["momentaryOverIntegratedLu"]:
            bad.append(f"{land}/{label}: momentary max {m['momentaryMax'] - m['lufs']:.1f} LU over integrated")
        if m["lra"] > t["lraLu"]:
            bad.append(f"{land}/{label}: LRA {m['lra']}")
        if m["truePeakDb"] > t["loopTruePeakDb"]:
            bad.append(f"{land}/{label}: mix true peak {m['truePeakDb']}")
    if "fricativeSnrDb" in rep and rep["fricativeSnrDb"] < t["fricativeSnrDb"]:
        bad.append(f"{land}: fricative-band SNR {rep['fricativeSnrDb']} dB < {t['fricativeSnrDb']}")
    for name, loop in [("bed", entry["bed"]), ("motif", entry["motif"]), ("ambience", entry["ambience"])] + list(entry["areas"].items()):
        if loop["loopFrames"] % SR:
            bad.append(f"{land}/{name}: loop is not a whole number of seconds")
    return bad


# --------------------------------------------------------------------------------------------- main

def write_json(path: Path, data: dict) -> None:
    path.write_text(json.dumps(data, indent=1, sort_keys=False) + "\n", encoding="utf-8")


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--land", action="append", choices=LANDS, help="build only these lands (repeatable)")
    ap.add_argument("--jobs", type=int, default=min(4, os.cpu_count() or 1))
    args = ap.parse_args(argv)
    if fluidsynth_version() != FLUIDSYNTH_VERSION:
        raise BuildError(f"FluidSynth {fluidsynth_version()} found; the files were made with {FLUIDSYNTH_VERSION}")
    if soundfont_sha256() != SOUNDFONT_SHA256:
        raise BuildError("the soundfont is not the FluidR3_GM.sf2 the files were made with")
    lands = args.land or LANDS
    for land in lands:
        load_sheet(land)  # fail fast on a broken sheet
    MUSIC.mkdir(parents=True, exist_ok=True)
    manifest_path, report_path = MUSIC / "manifest.json", HERE / "report.json"  # the report is not shipped
    manifest = json.loads(manifest_path.read_text()) if manifest_path.exists() and args.land else {"lands": {}}
    report = json.loads(report_path.read_text()) if report_path.exists() and args.land else {"lands": {}}
    tiles_dir = OUT / "tiles"
    tiles_dir.mkdir(parents=True, exist_ok=True)
    errors = []
    with ProcessPoolExecutor(max_workers=args.jobs) as pool:
        for land, result, err in pool.map(_build_one, lands):
            if err:
                errors.append(f"{land}: {err}")
                print(f"[music] {land}: FAILED\n{err}", file=sys.stderr)
                continue
            entry, rep, tiles = result
            manifest["lands"][land] = entry
            report["lands"][land] = rep
            np.savez_compressed(tiles_dir / f"{land}.npz", **{name: x.astype(np.float32) for name, x in tiles})
            print(f"[music] {land}: built", flush=True)
    if errors:
        return 1
    ordered = {land: manifest["lands"][land] for land in LANDS if land in manifest["lands"]}
    totals = {
        enc: sum(
            f["files"][enc]["bytes"]
            for e in ordered.values()
            for f in [e["bed"], e["motif"], e["ambience"], *e["areas"].values(), *e["cues"].values()]
        )
        for enc in ("webm", "m4a")
    }
    digest = sheets_hash()
    write_json(manifest_path, {
        "version": 1, "sourceRate": SR, "marginFrames": MARGIN, "sheetsHash": digest,
        "lands": ordered, "totals": totals, "credits": CREDITS,
    })
    all_fail = []
    for land in LANDS:
        if land in ordered:
            report["lands"][land]["failures"] = failures_for(land, ordered[land], report["lands"][land])
            all_fail += report["lands"][land]["failures"]
    write_json(report_path, {
        "sheetsHash": digest,
        "generatedAt": dt.datetime.now(dt.timezone.utc).replace(microsecond=0).isoformat(),
        "toolchain": {
            "fluidsynth": fluidsynth_version(), "soundfontSha256": SOUNDFONT_SHA256, "ffmpeg": ffmpeg_version(),
            "numpy": np.__version__, "python": sys.version.split()[0],
        },
        "thresholds": THRESHOLDS,
        "bitratesKbps": BITRATES,
        "totals": totals,
        "lands": {land: report["lands"][land] for land in LANDS if land in report["lands"]},
    })
    # The contact sheet of every land built so far.
    from spectro import contact_sheet

    rows = []
    for land in LANDS:
        p = tiles_dir / f"{land}.npz"
        if p.exists():
            with np.load(p) as z:
                rows.append((land, [(k, z[k].astype(np.float64)) for k in z.files]))
    contact_sheet(rows, OUT / "contact-sheet.png")
    summary(ordered, report["lands"])
    if all_fail:
        print("\n[music] FAILURES:\n  " + "\n  ".join(all_fail), file=sys.stderr)
        return 2
    return 0


def summary(manifest_lands: dict, report_lands: dict) -> None:
    print(f"\n{'land':10} {'mix':>6} {'amb':>6} {'TPmax':>6} {'LRA':>5} {'seam':>5} {'drift':>5} {'img':>6} {'webm KB':>8} {'m4a KB':>7}")
    for land, e in manifest_lands.items():
        r = report_lands[land]
        loops = [e["bed"], e["motif"], e["ambience"], *e["areas"].values()]
        tp = max(max(s["post"]["webm"]["truePeakDb"], s["post"]["m4a"]["truePeakDb"]) for s in r["stems"].values())
        seam = max(max(s["post"][enc]["seamStepRatio"] for enc in ("webm", "m4a")) for n, s in r["stems"].items() if n not in ("celebrate", "reward"))
        img = max(max(s["post"][enc]["imageDb"] for enc in ("webm", "m4a")) for s in r["stems"].values())
        lra = max(m["lra"] for m in r["mixes"].values())
        drift = max(r["stems"]["ambience"]["post"][enc].get("codecDriftDb", 0.0) for enc in ("webm", "m4a"))
        kb = {enc: sum(f["files"][enc]["bytes"] for f in [*loops, *e["cues"].values()]) / 1024 for enc in ("webm", "m4a")}
        print(f"{land:10} {e['mixLufs']['land']:6.2f} {e['ambience']['lufs']:6.2f} {tp:6.2f} {lra:5.2f} {seam:5.2f} {drift:5.2f} {img:6.1f} {kb['webm']:8.0f} {kb['m4a']:7.0f}")


if __name__ == "__main__":
    sys.exit(main())
