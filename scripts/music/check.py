"""Check the committed music without rendering it again.

    python3 scripts/music/check.py            # files, hashes, freshness, every recorded threshold
    python3 scripts/music/check.py --decode   # also decode every file and measure it again

Exit 0 when everything holds, 1 otherwise (each problem is printed). It needs no FluidSynth: it reads
public/audio/music/manifest.json and scripts/music/report.json, compares them with the files and with the sheets, and with
--decode re-measures each file through ffmpeg. Nothing here says the music is pleasant: Tyler must listen.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

from build import LANDS, MARGIN, MUSIC, PUBLIC, failures_for, sheets_hash  # noqa: E402
from measure import THRESHOLDS, cue_loudness, dual  # noqa: E402
from render import FLUIDSYNTH_VERSION, SOUNDFONT, SOUNDFONT_SHA256  # noqa: E402


def check(decode: bool) -> list[str]:
    problems: list[str] = []
    manifest = json.loads((MUSIC / "manifest.json").read_text(encoding="utf-8"))
    report = json.loads((HERE / "report.json").read_text(encoding="utf-8"))  # not shipped: lives beside the pipeline
    digest = sheets_hash()
    if manifest["sheetsHash"] != digest or report["sheetsHash"] != digest:
        problems.append("stale: the sheets or the pipeline changed since the last build (run npm run music:build)")
    tools = report["toolchain"]
    if tools["fluidsynth"] != FLUIDSYNTH_VERSION or tools["soundfontSha256"] != SOUNDFONT_SHA256:
        problems.append(f"the report was made with FluidSynth {tools['fluidsynth']} / another soundfont")
    if SOUNDFONT.exists():
        h = hashlib.sha256()
        with SOUNDFONT.open("rb") as f:
            for chunk in iter(lambda: f.read(1 << 20), b""):
                h.update(chunk)
        if h.hexdigest() != SOUNDFONT_SHA256:
            problems.append("the installed FluidR3_GM.sf2 differs from the one the files were made with")
    for land in LANDS:
        entry = manifest["lands"].get(land)
        rep = report["lands"].get(land)
        if not entry or not rep:
            problems.append(f"{land}: missing from the manifest or the report")
            continue
        problems += [f"{land}: {p}" for p in failures_for(land, entry, rep)]
        stems = {"bed": entry["bed"], "motif": entry["motif"], "ambience": entry["ambience"],
                 **{f"area_{p}": a for p, a in entry["areas"].items()}, **entry["cues"]}
        for name, stem in stems.items():
            for enc, info in stem["files"].items():
                path = PUBLIC / info["path"]
                if not path.exists():
                    problems.append(f"{info['path']}: missing")
                    continue
                data = path.read_bytes()
                if len(data) != info["bytes"] or hashlib.sha256(data).hexdigest() != info["sha256"]:
                    problems.append(f"{info['path']}: size or SHA-256 differs from the manifest")
                if decode:
                    problems += remeasure(land, name, stem, enc, path, rep["stems"][name])
    return problems


def remeasure(land: str, name: str, stem: dict, enc: str, path: Path, rep: dict) -> list[str]:
    """Decode one file and compare its loudness and true peak with the report."""
    from dsp import loudness, read_audio, true_peak_db

    loop = "loopFrames" in stem
    channels = stem["channels"]
    x = read_audio(path, 48000, channels)
    out = []
    if loop:
        body = x[MARGIN : MARGIN + stem["loopFrames"]]
        lufs = loudness(dual(body), True)["lufs"]
        if abs(lufs - rep["post"][enc]["lufs"]) > 0.05:
            out.append(f"{land}/{name}.{enc}: decodes at {lufs:.2f} LUFS, report says {rep['post'][enc]['lufs']}")
        limit = THRESHOLDS["loopTruePeakDb"]
    else:
        mm = cue_loudness(x[: stem["frames"]])["momentaryMax"]
        if abs(mm - rep["post"][enc]["momentaryMax"]) > 0.05:
            out.append(f"{land}/{name}.{enc}: momentary max {mm:.2f}, report says {rep['post'][enc]['momentaryMax']}")
        limit = THRESHOLDS["cueTruePeakDb"]
    tp = true_peak_db(x, False)
    if tp > limit:
        out.append(f"{land}/{name}.{enc}: true peak {tp:.2f} dBTP > {limit}")
    return out


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--decode", action="store_true", help="decode every file and measure it again")
    args = ap.parse_args(argv)
    problems = check(args.decode)
    for p in problems:
        print(f"[music:check] {p}", file=sys.stderr)
    print(f"[music:check] {'OK' if not problems else f'{len(problems)} problem(s)'}")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
