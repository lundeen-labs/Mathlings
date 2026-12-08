# Wonderlings music: credits

- **Instruments:** the Fluid R3 GM SoundFont (`FluidR3_GM.sf2`) by Frank Wen, released under the MIT licence
  (see `LICENSE-FluidR3.txt` beside this file). SHA-256 of the soundfont used:
  `74594e8f4250680adf590507a306655a299935343583256f3b722c48a1bc1cb0`.
- **Renderer:** FluidSynth 2.3.4 (LGPL-2.1), used as a tool; no FluidSynth code ships in the app.
- **Music:** every bed, motif, area motif and cue was composed for Wonderlings from the music sheets in
  `scripts/music/sheets/` by `scripts/music/build.py` (rule-based composition with fixed seeds).
- **Nature sounds:** every ambience was synthesized for Wonderlings with numpy (`scripts/music/ambience.py`).
  No recordings, samples or sound libraries were used, and nothing was downloaded.
- **Encoding:** ffmpeg (libopus for WebM/Opus, the native AAC encoder for M4A).

Grown-ups' credit line: "Music played on the Fluid R3 GM SoundFont by Frank Wen (MIT licence)."
