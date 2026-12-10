"""FluidSynth renders cyclically at every loop length the sheets use (critique H1).

Renders a reverb-heavy test stem (a held pad chord and harp plucks) four cycles long at each length and checks
cycle 3 against cycle 4, as build.py does. Also records the critique's evidence: a loop that is not a whole
number of seconds never becomes cyclic. Needs FluidSynth 2.3.4 and FluidR3_GM.sf2 (skipped without them).
"""

import shutil
import unittest
from pathlib import Path

import numpy as np

from compose import TPS, Note, Part, loop_seconds, load_sheet
from render import CYCLE_TOLERANCE, SOUNDFONT, RenderError, render_part

SHEETS = sorted(p.stem for p in (Path(__file__).resolve().parent / "sheets").glob("*.json"))
HAVE_SYNTH = shutil.which("fluidsynth") is not None and SOUNDFONT.exists()
REVERB = {"roomSize": 0.9, "level": 0.6, "damp": 0.2, "width": 1.0}  # the longest tail any sheet asks for


def test_part(seconds: float, program: int) -> Part:
    ticks = int(round(seconds * TPS))
    part = Part("test", program)
    step = TPS // 2
    for k, start in enumerate(range(0, ticks - step // 2, step)):  # a note every half second, ringing over the wrap
        part.notes.append(Note(start, min(step * 3, ticks), 60 + (0, 4, 7, 12)[k % 4], 60))
    return part


@unittest.skipUnless(HAVE_SYNTH, "FluidSynth or FluidR3_GM.sf2 not installed")
class CyclicRenderTest(unittest.TestCase):
    def test_every_sheet_length_renders_cyclic(self):
        lengths = set()
        for land in SHEETS:
            sheet = load_sheet(land)
            lengths |= {round(loop_seconds(sheet, sheet["loopBars"])), round(loop_seconds(sheet, sheet["areaBars"]))}
        for seconds in sorted(lengths):
            for program in (46, 89):  # a harp (long ring) and a warm pad (sustain)
                part = test_part(seconds, program)
                x, diff = render_part(part, seconds * TPS, True, REVERB, f"{seconds}s/{program}")
                self.assertLessEqual(diff, CYCLE_TOLERANCE, f"{seconds} s, program {program}")
                self.assertEqual(x.shape[0], seconds * 48000)

    def test_a_loop_that_is_not_whole_seconds_is_refused(self):
        part = test_part(12.8, 46)
        with self.assertRaises(RenderError):
            render_part(part, int(12.8 * TPS), True, REVERB, "12.8s")

    def test_evidence_reverb_does_not_repeat_at_12_8_seconds(self):
        # The critique's measurement, kept as a regression record: 12.8 s never becomes cyclic in FluidSynth 2.3.4.
        import render as R

        ticks = int(12.8 * TPS)
        part = test_part(12.8, 46)
        stem_len = ticks
        frames = stem_len * 48000 // TPS
        from compose import Stem, write_midi
        import tempfile

        with tempfile.TemporaryDirectory() as tmp:
            midi, wav = Path(tmp) / "p.mid", Path(tmp) / "p.wav"
            write_midi(Stem("p", [part], stem_len, True), midi, 4)
            R.fluidsynth(midi, wav, REVERB)
            x = R.read_audio(wav)
        diff = float(np.abs(x[2 * frames : 3 * frames] - x[3 * frames : 4 * frames]).max())
        self.assertGreater(diff, CYCLE_TOLERANCE)


if __name__ == "__main__":
    unittest.main()
