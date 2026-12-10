import marimo

__generated_with = "0.24.2"
app = marimo.App(width="full")


@app.cell
def _():
    import json
    import math
    from pathlib import Path

    import altair as alt
    import duckdb
    import marimo as mo
    import pandas as pd

    return Path, alt, duckdb, json, math, mo, pd


@app.cell
def _(mo):
    mo.md(
        r"""
# Wonderlings music: loudness, seams and the voice over the music

**Problem.** Every land has music now (`scripts/music/`, rendered into `public/audio/music/`). Nobody who
built it can hear it, so every claim rests on measurement. This board loads every measurement of
`scripts/music/report.json` into DuckDB (tables `music_stems`, `music_mixes`, `music_voice`) so the
numbers stay queryable, and recomputes the voice-first margin live from the controls.

**The rule (spec 1.5).** While a line is spoken, the voice is at least 15 LU above the music and nature
sounds together at every setting, and at least 20 LU above at the default settings.

**Tyler must listen.** None of this says whether a loop is pleasant or a land sounds like its sound line.
"""
    )
    return


@app.cell
def _(Path, duckdb, json, pd):
    ROOT = Path(__file__).resolve().parents[1]
    report = json.loads((ROOT / "scripts/music/report.json").read_text(encoding="utf-8"))
    manifest = json.loads((ROOT / "public/audio/music/manifest.json").read_text(encoding="utf-8"))
    narration = json.loads((ROOT / "audio/narrationLevels.json").read_text(encoding="utf-8"))

    _rows = []
    for _land, _rep in report["lands"].items():
        for _stem, _s in _rep["stems"].items():
            _kind = "cue" if _stem in ("celebrate", "reward") else ("area" if _stem.startswith("area_") else _stem)
            _post = _s["post"]
            _rows.append({
                "land": _land,
                "stem": _stem,
                "kind": _kind,
                "lufs": _s["lufs"],
                "momentary_max_lufs": _s["momentaryMax"],
                "short_term_max_lufs": _s["shortTermMax"],
                "loudness_range_lu": _s["lra"],
                "true_peak_dbtp": max(_post["webm"]["truePeakDb"], _post["m4a"]["truePeakDb"]),
                "seam_step_ratio": max(_post[e].get("seamStepRatio", float("nan")) for e in ("webm", "m4a")),
                "speech_band_share": _s.get("speechBandShare", float("nan")),
                "longest_silence_s": _s.get("longestSilenceSec", float("nan")),
                "image_db": max(_post["webm"]["imageDb"], _post["m4a"]["imageDb"]),
                "webm_kb": _post["bytes"]["webm"] / 1024,
                "m4a_kb": _post["bytes"]["m4a"] / 1024,
            })
    stems = pd.DataFrame(_rows)
    mixes = pd.DataFrame([
        {"land": _land, "mix": _name, "lufs": _m["lufs"], "momentary_max_lufs": _m["momentaryMax"], "loudness_range_lu": _m["lra"]}
        for _land, _rep in report["lands"].items() for _name, _m in _rep["mixes"].items()
    ])
    import os

    _db_path = os.environ.get("WONDERLINGS_DUCKDB") or str(ROOT / "notebooks" / "research.duckdb")  # gitignored
    try:
        db = duckdb.connect(_db_path)
    except duckdb.IOException:  # another notebook holds the file
        db = duckdb.connect(":memory:")
    db.execute("CREATE OR REPLACE TABLE music_stems AS SELECT * FROM stems")
    db.execute("CREATE OR REPLACE TABLE music_mixes AS SELECT * FROM mixes")
    return db, manifest, mixes, narration, report, stems


@app.cell
def _(mo, narration):
    music_level = mo.ui.slider(0.2, 1.0, step=0.2, value=0.6, label="Music level (grown-ups' setting, 0..1)")
    calm = mo.ui.switch(value=False, label="Calm mode")
    duck_db = mo.ui.slider(-20, 0, step=1, value=-12, label="Music duck depth under speech (dB)")
    amb_duck_db = mo.ui.slider(-20, 0, step=1, value=-10, label="Nature-sound duck depth under speech (dB)")
    screen = mo.ui.dropdown(["land page", "activity"], value="land page", label="Screen")
    voice = mo.ui.slider(-26, -16, step=0.5, value=float(narration["narrationLufs"]), label="Narration level (LUFS)")
    mo.vstack([mo.hstack([music_level, calm, screen]), mo.hstack([duck_db, amb_duck_db, voice])])
    return amb_duck_db, calm, duck_db, music_level, screen, voice


@app.cell
def _(amb_duck_db, calm, db, duck_db, manifest, math, mo, music_level, pd, screen, voice):
    _level_db = 20 * math.log10(music_level.value)
    _rows = []
    for _land, _e in manifest["lands"].items():
        _activity = screen.value == "activity"
        _quiet = _e["activityProfile"] == "quiet"
        # Which layers play (spec 1.1): calm drops the motif; reading activities and calm activities keep ambience only.
        _music_plays = not (_activity and (_quiet or calm.value))
        _trim = (-6 if _activity else 0) + (-6 if calm.value and not _activity else 0) + (-2 if calm.value and _activity else 0)
        _music = (_e["mixLufs"]["land"] if not calm.value else _e["bed"]["lufs"]) + _level_db + _trim + duck_db.value
        _amb = _e["ambience"]["lufs"] + _level_db + _trim + amb_duck_db.value + (-4 if _activity and _quiet else 0)
        _power = (10 ** (_music / 10) if _music_plays else 0) + 10 ** (_amb / 10)
        _bg = 10 * math.log10(_power)
        _rows.append({"land": _land, "music_lufs": round(_music, 2) if _music_plays else None,
                      "ambience_lufs": round(_amb, 2), "background_lufs": round(_bg, 2),
                      "voice_margin_lu": round(voice.value - _bg, 2)})
    voice_df = pd.DataFrame(_rows)
    db.execute("CREATE OR REPLACE TABLE music_voice AS SELECT * FROM voice_df")
    _worst = voice_df.loc[voice_df["voice_margin_lu"].idxmin()]
    mo.md(
        rf"""
$$\text{{margin}} = V - 10\log_{{10}}\!\left(10^{{M/10}} + 10^{{A/10}}\right)$$

| Symbol | Name | What it holds | Units | Now |
|---|---|---|---|---|
| $V$ | voice | the narration's level | LUFS | {voice.value:.1f} |
| $M$ | music | bed + motif loudness + level ({_level_db:.1f} dB) + trims + duck ({duck_db.value} dB) | LUFS | per land |
| $A$ | ambience | nature sounds + level + trims + duck ({amb_duck_db.value} dB) | LUFS | per land |
| margin | voice-to-background ratio | how far the voice stands above everything else | LU | worst: **{_worst['voice_margin_lu']:.1f}** ({_worst['land']}) |

Rule: at least 15 LU everywhere, 20 LU at the defaults (music 0.6, calm off).
"""
    )
    return (voice_df,)


@app.cell
def _(alt, mo, voice_df):
    _base = alt.Chart(voice_df).encode(x=alt.X("land:N", sort="-y", title="Land"))
    _bars = _base.mark_bar(color="#0072B2").encode(y=alt.Y("voice_margin_lu:Q", title="Voice margin over music + nature (LU)"),
                                                   tooltip=list(voice_df.columns))
    _rules = alt.Chart(voice_df.assign(floor=15, default=20)).mark_rule(strokeDash=[4, 3])
    _chart = (_bars + _rules.encode(y="floor:Q", color=alt.value("#D55E00")) + _rules.encode(y="default:Q", color=alt.value("#009E73")))
    mo.ui.altair_chart(_chart.properties(height=280, title="Dashed: 15 LU floor (vermillion), 20 LU default target (green)"))
    return


@app.cell
def _(mo, stems):
    COLUMNS = {
        "lufs": "Integrated loudness (LUFS)",
        "momentary_max_lufs": "Loudest 400 ms (LUFS)",
        "short_term_max_lufs": "Loudest 3 s (LUFS)",
        "loudness_range_lu": "Loudness range (LU)",
        "true_peak_dbtp": "True peak after decode (dBTP)",
        "seam_step_ratio": "Loop seam step / in-body p99.9 step",
        "speech_band_share": "Share of energy in 1-4 kHz",
        "longest_silence_s": "Longest stretch under -50 dBFS (s)",
        "image_db": "Upsampling images 12-17 kHz (dB re total)",
        "webm_kb": "Opus file size (KB)",
        "m4a_kb": "AAC file size (KB)",
    }
    kind = mo.ui.multiselect(sorted(stems["kind"].unique()), value=sorted(stems["kind"].unique()), label="Stem kinds")
    bins = mo.ui.slider(5, 40, step=1, value=15, label="Bins")
    log_scale = mo.ui.switch(value=False, label="Log count axis")
    mo.hstack([kind, bins, log_scale])
    return COLUMNS, bins, kind, log_scale


@app.cell
def _(COLUMNS, alt, bins, kind, log_scale, mo, stems):
    _df = stems[stems["kind"].isin(kind.value)]
    _palette = ["#E69F00", "#56B4E9", "#009E73", "#F0E442", "#0072B2", "#D55E00", "#CC79A7"]
    _panels = []
    for _i, (_col, _title) in enumerate(COLUMNS.items()):
        _d = _df[["land", "stem", "kind", _col]].dropna()
        if _d.empty:
            continue
        _y = alt.Y("count():Q", title="Stems", scale=alt.Scale(type="symlog") if log_scale.value else alt.Scale())
        _panels.append(alt.Chart(_d).mark_bar(color=_palette[_i % len(_palette)]).encode(
            x=alt.X(f"{_col}:Q", bin=alt.Bin(maxbins=bins.value), title=_title), y=_y, tooltip=["count():Q"],
        ).properties(width=260, height=150, title=_title))
    _rows = [alt.hconcat(*_panels[i : i + 4]) for i in range(0, len(_panels), 4)]
    mo.ui.altair_chart(alt.vconcat(*_rows))
    return


@app.cell
def _(db, mo):
    mo.md("**Per land (from DuckDB `music_stems`):** loudest true peak, worst seam, bytes per encoding.")
    mo.ui.table(db.execute(
        "SELECT land, round(max(true_peak_dbtp),2) AS worst_true_peak_dbtp, round(max(seam_step_ratio),2) AS worst_seam_ratio, "
        "round(sum(webm_kb)) AS opus_kb, round(sum(m4a_kb)) AS aac_kb, count(*) AS stems FROM music_stems GROUP BY land ORDER BY land"
    ).df())
    return


if __name__ == "__main__":
    app.run()
