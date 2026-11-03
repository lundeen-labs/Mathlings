#!/usr/bin/env bash
# Render every land's art on the local ComfyUI, in order, skipping whatever is already drawn, so the queue can be
# stopped (for example to free the GPU for a narration render) and started again without repeating work.
#   1. three adventure-map candidates for every land beyond the Jungle (first: the maps carry most of a land's look)
#   2. the frames of every animal whose base picture is chosen (BASES below: animal:base number)
#   3. four base picture candidates for every native animal that has none yet
# Usage: bash scripts/sprites/queue_natives.sh > E:/tmp/natives_queue.log 2>&1   (ComfyUI running on 127.0.0.1:8188)
set -euo pipefail  # stop on the first failure, so a sick GPU never burns the night
cd "$(dirname "$0")/../.."  # the repo root
PY="${COMFY_PYTHON:-E:/ComfyUI/.venv/Scripts/python.exe}"  # the ComfyUI venv's Python (has PIL)
RAW="E:/tmp/sprites-raw"  # where generate.py writes, outside the repo

LANDS=$("$PY" -c "import sys; sys.path.insert(0, 'scripts/sprites'); import cast; print(' '.join(cast.LANDS))")  # every land beyond the Jungle
for l in $LANDS; do  # 1. map candidates; generate.py skips candidates already drawn
  "$PY" scripts/sprites/generate.py land "$l" --seeds 3 --seed-offset 10  # three maps to choose from (seeds 10+: the label-free prompt of 2026-11-02)
done

# The chosen base picture of each animal, after looking at its contact sheet (edit as more are chosen).
BASES="shelly:2 otto:1 clementine:0 inky:0"

for ab in $BASES; do  # 2. frames; generate.py skips frames already cut
  "$PY" scripts/sprites/generate.py frames "${ab%%:*}" --base "${ab##*:}"  # every sequence from the chosen base
done

NATIVES=$("$PY" -c "import sys; sys.path.insert(0, 'scripts/sprites'); import cast; print(' '.join(cast.NATIVES))")  # every native, from cast.py
for a in $NATIVES; do  # 3. base candidates
  [ -f "$RAW/$a/base3.cut.png" ] && continue  # already has all four
  "$PY" scripts/sprites/generate.py base "$a" --seeds 4  # four candidates to choose from
done

echo "queue done"  # the log's last line when everything is drawn
