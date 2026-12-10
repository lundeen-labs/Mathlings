"""Render composed parts with FluidSynth and cut one exactly repeating cycle out of each.

Every part (one instrument of one stem) is rendered on its own, so the stem's balance is set by measured
loudness in numpy rather than guessed with MIDI volume, and FluidSynth's polyphony limit never steals a voice
from one instrument for another. FluidSynth is linear (reverb included), so the sum of the parts is what one
render of all of them would give.

A loop part is rendered as 4 cycles with chorus off (its LFO does not repeat with the loop) and reverb on.
With whole-second loops, cycle 3 and cycle 4 are identical to float precision (critique H1, measured: loops
of 25.6, 19.2 or 12.8 s never became cyclic; 9 s and 8 s loops needed two cycles of pre-roll). Cycle 3 already
carries cycle 2's reverb and note tails, so it wraps seamlessly. test_render.py checks every loop length the
sheets use.
"""

from __future__ import annotations

import hashlib
import re
import subprocess
import tempfile
from pathlib import Path

import numpy as np

from compose import TPS, Part, Stem, write_midi
from dsp import SR, read_audio

SOUNDFONT = Path("/usr/share/sounds/sf2/FluidR3_GM.sf2")  # Debian/Ubuntu fluid-soundfont-gm (MIT, Frank Wen)
# The exact soundfont and renderer the committed files came from (critique M13: FluidSynth's output is
# version-specific). build.py records both in report.json; check.py refuses to compare against another pair.
SOUNDFONT_SHA256 = "74594e8f4250680adf590507a306655a299935343583256f3b722c48a1bc1cb0"
FLUIDSYNTH_VERSION = "2.3.4"
CYCLES = 4  # render this many cycles of a loop
CUT = 2  # and keep this one (0-based): cycle 3
CYCLE_TOLERANCE = 1e-4  # max abs difference between the kept cycle and the next one


class RenderError(Exception):
    """FluidSynth failed or a loop did not come out cyclic."""


def fluidsynth_version() -> str:
    out = subprocess.run(["fluidsynth", "--version"], capture_output=True, text=True, check=True).stdout
    m = re.search(r"FluidSynth runtime version (\S+)", out)
    return m.group(1) if m else out.strip().splitlines()[0]


def soundfont_sha256() -> str:
    h = hashlib.sha256()
    with SOUNDFONT.open("rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def fluidsynth(midi: Path, wav: Path, reverb: dict) -> None:
    cmd = [
        "fluidsynth", "-ni", "-q",
        "-C", "0",  # chorus off: its LFO would break the loop
        "-R", "1",
        "-g", "0.5",
        "-r", str(SR),
        "-o", f"synth.reverb.room-size={reverb.get('roomSize', 0.5)}",
        "-o", f"synth.reverb.damp={reverb.get('damp', 0.4)}",
        "-o", f"synth.reverb.width={reverb.get('width', 0.8)}",
        "-o", f"synth.reverb.level={reverb.get('level', 0.4)}",
        "-o", "audio.file.type=wav",
        "-o", "audio.file.format=float",
        "-F", str(wav), str(SOUNDFONT), str(midi),
    ]
    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode != 0 or not wav.exists():
        raise RenderError(f"fluidsynth failed: {res.stderr[-500:]}")


def render_part(part: Part, length_ticks: int, loop: bool, reverb: dict, name: str = "part") -> tuple[np.ndarray, float]:
    """Render one part. Loops: (one cycle, the cycle diff). One-shots: (the part plus 2 s of tail, 0.0)."""
    stem = Stem(name, [part], length_ticks, loop)
    with tempfile.TemporaryDirectory() as tmp:
        midi = Path(tmp) / "part.mid"
        wav = Path(tmp) / "part.wav"
        write_midi(stem, midi, CYCLES if loop else 1)
        fluidsynth(midi, wav, reverb)
        x = read_audio(wav)
    frames = length_ticks * SR // TPS
    if not loop:
        out = np.zeros((frames + 2 * SR, 2))
        n = min(len(x), len(out))
        out[:n] = x[:n]
        return out, 0.0
    if length_ticks % TPS:
        raise RenderError(f"{name}: loop is not a whole number of seconds")
    if len(x) < (CUT + 2) * frames:
        raise RenderError(f"{name}: render too short ({len(x)} < {(CUT + 2) * frames})")
    kept = x[CUT * frames : (CUT + 1) * frames]
    following = x[(CUT + 1) * frames : (CUT + 2) * frames]
    diff = float(np.abs(kept - following).max())
    if diff > CYCLE_TOLERANCE:
        raise RenderError(f"{name}: cycles differ by {diff:.2e} (> {CYCLE_TOLERANCE})")
    return kept.copy(), diff
