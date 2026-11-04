#!/usr/bin/env bash
# Pack one animal whose frames are all drawn and reviewed, so the app can show it: records its chosen base picture,
# then exports its frames and its six talking mouths to public/sprites/<animal>/ (WebP). Add the animal to DRAWN in
# game/characters/types.ts afterwards (game/characters/roster.test.ts checks the folders and DRAWN agree).
# Usage: bash scripts/sprites/ship_animal.sh <animal> <base number>     e.g. ship_animal.sh shelly 2
set -euo pipefail  # stop on the first failure
cd "$(dirname "$0")/../.."  # the repo root
PY="${COMFY_PYTHON:-C:/ComfyUI/.venv/Scripts/python.exe}"  # the ComfyUI venv's Python (PIL, numpy, scipy)
echo "$2" > "E:/tmp/sprites-raw/$1/chosen.txt"  # the base every frame was drawn from (pack.py reads it)
"$PY" scripts/sprites/pack.py animal "$1"  # every sequence's frames and the breathing idle loop
"$PY" scripts/sprites/pack.py mouths "$1"  # the six lip-sync mouths laid onto the resting frame
