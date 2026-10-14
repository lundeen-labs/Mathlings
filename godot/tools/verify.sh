#!/usr/bin/env bash
# One command to verify the Godot build: import, unit tests (GUT, headless), then a
# windowed autoplay of every region that saves screenshots to $1 (default ./builds/shots).
set -euo pipefail
cd "$(dirname "$0")/.."
GODOT="${GODOT:-$LOCALAPPDATA/Microsoft/WinGet/Packages/GodotEngine.GodotEngine_Microsoft.Winget.Source_8wekyb3d8bbwe/Godot_v4.7.2-stable_win64_console.exe}"
OUT="${1:-builds/shots}"
mkdir -p "$OUT"
"$GODOT" --headless --path . --import >/dev/null 2>&1
"$GODOT" --headless --path . -s addons/gut/gut_cmdln.gd -gdir=res://test -gexit -gconfig=
for r in number_meadow fact_forest place_valley balance_bay; do
  "$GODOT" --path . --rendering-driver opengl3 --resolution 1280x800 -- --autoplay="$r" --shot="$(realpath "$OUT")/$r"
done
echo "verify: tests passed; screenshots in $OUT"
