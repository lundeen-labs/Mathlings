# Redraw named frames that a visual check found wrong, then re-pack those animals (core frames and mouths).
# Input: a text file, one animal per line, "<id>: <stem>,<stem>,..." where a stem is the packed frame name
# (celebrate3_04); lines ending in ": none" are skipped. Frames are drawn one at a time on the local ComfyUI
# (GPU work is serial), each round with a new seed. Run it while no other generator is running.
# Usage: pwsh -File scripts/sprites/reroll.ps1 -List E:\tmp\qc\reroll.txt [-SeedOffset 200]
param([Parameter(Mandatory)][string]$List, [int]$SeedOffset = 200)  # the flagged-frame list, the seed shift for redraws

$env:COMFYUI_DIR = "$env:LOCALAPPDATA\Programs\ComfyUI"  # the ComfyUI install
$env:SPRITE_SIDE = "768"  # the same edit size the frames were drawn at
$py = "$env:COMFYUI_DIR\.venv\Scripts\python.exe"  # ComfyUI's Python
$raw = "E:\tmp\sprites-raw"  # where generate.py keeps frames
Set-Location (Join-Path $PSScriptRoot "..\..")  # the repo root
foreach ($line in Get-Content $List) {  # one animal per line
  if ($line -notmatch '^\s*(\w+)\s*:\s*([^|]+)') { continue }  # not a list line
  $a = $Matches[1]; $stems = $Matches[2].Trim()  # the animal and its flagged frames
  if ($stems -eq "none" -or -not $stems) { continue }  # nothing to redraw
  $seqs = @()  # the sequences touched
  foreach ($s in $stems.Split(",") | ForEach-Object { $_.Trim() } | Where-Object { $_ }) {  # each flagged frame
    if ($s -like "mouth_*" -or $s -like "idle_*") { "  $a ${s}: made from the base by pack, not redrawn"; continue }  # pack makes these
    Get-ChildItem "$raw\$a" -Recurse -Filter "${a}_$s.*" | Remove-Item -Force  # drop the bad frame so generate redraws it
    $seqs += ($s -replace "_\d+$", "")  # its sequence
  }
  if (-not $seqs) { continue }  # only pack-made frames were listed
  $b = (Get-Content "$raw\$a\chosen.txt").Trim()  # the base the frames are edits of
  & $py scripts/sprites/generate.py frames $a --base $b --only (($seqs | Select-Object -Unique) -join ",") --seed-offset $SeedOffset  # redraw
  & $py scripts/sprites/pack.py animal $a  # re-pack its core frames
  & $py scripts/sprites/pack.py mouths $a  # and its mouths
  "REROLLED $a $($seqs.Count) frames"  # per-animal result
}
"ALL REROLLS DONE"  # the log's last line
