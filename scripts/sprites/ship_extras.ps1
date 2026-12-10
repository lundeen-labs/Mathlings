# Paint and pack every animal's extended library (scripts/sprites/cast_extras.py: emotions, gestures, actions,
# about 182 frames an animal) on the local ComfyUI (127.0.0.1:8188), one animal at a time (GPU work is serial).
# For each animal: draw the extra frames still missing from its chosen base, pack them, re-roll every frame the
# packer flags (up to 3 rounds, a new seed each round), and write public/sprites/<id>/extras.json.
# Resumable: frames already drawn are skipped. Prints "EXTRAS <id> <n> sequences" after each animal.
# Usage: pwsh -File scripts/sprites/ship_extras.ps1 [-Ids pixel,newton] *> E:\tmp\ship_extras.log
param([string]$Ids = "")  # comma-separated animals; empty does every drawn animal, Jungle first

$ErrorActionPreference = "Continue"  # one animal failing never stops the rest
$env:COMFYUI_DIR = "$env:LOCALAPPDATA\Programs\ComfyUI"  # the ComfyUI install
$env:SPRITE_SIDE = "768"  # 768 px edits: about 18 s a frame, plenty for the 264 px sprites
$py = "$env:COMFYUI_DIR\.venv\Scripts\python.exe"  # ComfyUI's Python (PIL, numpy, scipy)
$raw = "E:\tmp\sprites-raw"  # generate.py's output, outside the repo
Set-Location (Join-Path $PSScriptRoot "..\..")  # the repo root
# Every drawn animal, Jungle and Reef first (they are on screen most), then the lands in story order.
$order = "pixel,newton,beaker,rhythm,atlas,sage,palette,zen,echo,journey,shelly,otto,clementine,inky," +
  "bluebell,albert,hummy,gus,cammie,rosie,finn,tilly,gracie,marty,luna,yuki,mo,gigi,ziggy,leo,frost,poppy,bo,bella," +
  "lumi,orbit,nova,twinkle,dash,kip,paddle,sal,ripple,nell,bea,nutmeg,inchy,hazel,dabble,penny,roxie,millie,ollie,mimi," +
  "dottie,clover,chip,rory,bruno,sunny,ringo,tucker,patch,hattie,moss,zip,benny"  # the 67 animals
$list = @(($(if ($Ids) { $Ids } else { $order })).Split(",") | Where-Object { $_ })  # the animals this run

foreach ($a in $list) {  # one animal at a time
  $b = (Get-Content "$raw\$a\chosen.txt").Trim()  # the base its frames are drawn from
  & $py scripts/sprites/generate.py frames $a --base $b --extras  # draw the extra frames still missing
  if ($LASTEXITCODE -ne 0) { "FAILED draw $a"; continue }  # the GPU job failed: leave this animal for a rerun
  for ($round = 1; $round -le 3; $round++) {  # pack, then re-roll what the packer flags
    $out = & $py scripts/sprites/pack.py extras $a 2>&1  # pack and write the manifest
    $bad = @($out | Select-String "RE-ROLL (\S+)\.cut\.png" | ForEach-Object { $_.Matches[0].Groups[1].Value })  # flagged frame stems
    if (-not $bad.Count) { break }  # every frame passed
    "  $a round ${round}: re-rolling $($bad -join ', ')"  # log what is redrawn
    $seqs = @()  # the sequences those frames belong to
    foreach ($stem in $bad) {  # e.g. pixel_dance_03
      Get-ChildItem "$raw\$a" -Recurse -Filter "$stem.*" | Remove-Item -Force  # drop the bad frame so it is redrawn
      $seqs += ($stem -replace "^${a}_", "" -replace "_\d+$", "")  # its sequence name
    }
    & $py scripts/sprites/generate.py frames $a --base $b --extras --only (($seqs | Select-Object -Unique) -join ",") --seed-offset (100 * $round)  # redraw
  }
  $out = & $py scripts/sprites/pack.py extras $a 2>&1  # final pack and manifest
  "EXTRAS $a $(@($out | Select-String 'extras:') -join ' ') (flagged left: $(@($out | Select-String 'RE-ROLL').Count))"  # per-animal result
}
"ALL EXTRAS DONE"  # the log's last line
