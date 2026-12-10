"""Every sheet composes and its notes obey the rules of spec 3.2 (python3 -m unittest discover scripts/music)."""

import json
import unittest
from pathlib import Path

from compose import Grid, compose_land, load_sheet, loop_seconds
from theory import COUNT_SCALES, dissonant_pairs

SHEETS = sorted(p.stem for p in (Path(__file__).resolve().parent / "sheets").glob("*.json"))
TICKY = {42, 44, 46, 75, 76, 77}  # hi-hats, claves, wood blocks
VOCAL = {52, 53, 54, 85, 91, 94}


class ComposeTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.composed = {land: compose_land(land) for land in SHEETS}

    def test_fifteen_soundscapes(self):
        self.assertEqual(len(SHEETS), 15)

    def test_tempo_and_whole_second_loops(self):
        for land in SHEETS:
            sheet = load_sheet(land)
            self.assertTrue(60 <= sheet["bpm"] <= 100, land)
            self.assertEqual(sheet["loopBars"] % sheet["areaBars"], 0, land)
            for bars in (sheet["loopBars"], sheet["areaBars"]):
                secs = loop_seconds(sheet, bars)
                self.assertAlmostEqual(secs, round(secs), places=9, msg=land)
                self.assertEqual(round(secs) * 48000 % 192, 0, land)
            self.assertEqual(len(sheet["progression"]), sheet["areaBars"], land)

    def test_every_note_in_scale_and_no_bed_clash(self):
        for land, (sheet, stems) in self.composed.items():
            for stem in stems:
                triples = []
                for part in stem.parts:
                    if part.drum:
                        continue
                    for n in part.notes:
                        self.assertIn((n.pitch - sheet["tonicMidi"]) % 12, sheet["scale"], f"{land}/{stem.name}/{part.name}")
                        self.assertTrue(30 <= n.vel <= 80, f"{land}/{stem.name}: velocity {n.vel}")
                        if stem.name == "bed":
                            triples.append((n.start, n.start + n.dur, n.pitch))
                self.assertEqual(dissonant_pairs(triples), [], f"{land}/{stem.name}")

    def test_heads_are_literal_small_leaps_in_the_count_scale(self):
        for land in SHEETS:
            sheet = load_sheet(land)
            head = sheet["motif"]["head"]
            self.assertTrue(all(abs(a - b) <= 5 for a, b in zip(head, head[1:])), land)
            self.assertTrue(all(h % 12 in COUNT_SCALES[sheet["scaleName"]] for h in head), land)

    def test_melodies_move_mostly_by_step_and_end_on_1_3_or_5(self):
        for land, (sheet, stems) in self.composed.items():
            for stem in stems:
                if not stem.loop or stem.name == "bed":
                    continue
                lead = stem.parts[0].notes
                pitches = [n.pitch for n in lead]
                self.assertLessEqual(max(pitches) - min(pitches), 14, f"{land}/{stem.name}")
                self.assertTrue(all(abs(a - b) <= 7 for a, b in zip(pitches, pitches[1:])), f"{land}/{stem.name}")
                third = 3 if 3 in sheet["scale"] and 4 not in sheet["scale"] else 4
                self.assertIn((pitches[-1] - sheet["tonicMidi"]) % 12, {0, third, 7}, f"{land}/{stem.name}")

    def test_percussion_never_ticks(self):
        for land, (sheet, stems) in self.composed.items():
            grid = Grid(sheet["meter"], sheet["bpm"])
            bar = grid.tick(grid.steps_per_bar)
            for stem in stems:
                for part in stem.parts:
                    if not part.drum:
                        continue
                    self.assertFalse({n.pitch for n in part.notes} & TICKY, f"{land}/{stem.name}")
                    per_bar = {}
                    for n in part.notes:
                        per_bar[n.start // bar] = per_bar.get(n.start // bar, 0) + 1
                    self.assertLessEqual(max(per_bar.values()), 4, f"{land}/{stem.name}")
            if land == "sky":  # Sundial Peak tells the time: no percussion at all
                area = next(s for s in stems if s.name == "area_sundial_peak")
                self.assertFalse(any(p.drum for p in area.parts))

    def test_no_voice_like_pad_in_a_bed(self):
        for land, (_sheet, stems) in self.composed.items():
            bed = next(s for s in stems if s.name == "bed")
            self.assertFalse({p.program for p in bed.parts if not p.drum} & VOCAL, land)

    def test_cues_fit_the_shared_four_seconds(self):
        for land in SHEETS:
            cues = load_sheet(land)["cues"]
            self.assertLessEqual(cues["celebrate"]["seconds"] + cues["reward"]["seconds"], 4.0, land)

    def test_reading_lands_have_steady_dull_ambience(self):
        for land in SHEETS:
            sheet = json.loads((Path(__file__).resolve().parent / "sheets" / f"{land}.json").read_text())
            if sheet["activityProfile"] != "quiet":
                continue
            self.assertLessEqual(sheet["ambience"]["lowpassHz"], 3000, land)
            for layer in sheet["ambience"]["layers"]:
                self.assertTrue(layer.get("stationary"), f"{land} {layer['kind']}")

    def test_composition_is_deterministic(self):
        a = compose_land("reef")[1]
        b = compose_land("reef")[1]
        self.assertEqual([[(n.start, n.pitch, n.vel) for n in p.notes] for s in a for p in s.parts],
                         [[(n.start, n.pitch, n.vel) for n in p.notes] for s in b for p in s.parts])


if __name__ == "__main__":
    unittest.main()
