# Ship every native animal's painted chibi frames, one land at a time, on the local ComfyUI (127.0.0.1:8188).
# For each animal: draw any frames still missing from its chosen base, pack them into public/sprites/<animal>/,
# re-roll every frame the packer flags (up to 3 rounds, a new seed each round), then pack the six talking mouths.
# Prints "LAND <name> DONE <ids>" after each land, so a watcher can add those ids to DRAWN_NATIVES and commit.
# Usage: pwsh -File scripts/sprites/ship_natives.ps1 [-Lands sky,desert] *> E:\tmp\ship_natives.log
param([string]$Lands = "")  # comma-separated land keys to ship; empty ships every land below

$ErrorActionPreference = "Continue"  # one animal failing never stops the rest
$env:COMFYUI_DIR = "$env:LOCALAPPDATA\Programs\ComfyUI"  # the ComfyUI install (moved here 2026-12-07)
$py = "$env:COMFYUI_DIR\.venv\Scripts\python.exe"  # ComfyUI's Python (PIL, numpy, scipy)
$raw = "E:\tmp\sprites-raw"  # generate.py's output, outside the repo
Set-Location (Join-Path $PSScriptRoot "..\..")  # the repo root

# Each land's natives with their chosen base picture, in story order (BASES in queue_natives.sh,
# NATIVE_IDS in game/characters/types.ts). The Coral Reef's four already ship.
$plan = [ordered]@{
  sky = "bluebell:2 albert:2 hummy:3 gus:3"  # Sky Isles
  desert = "cammie:0 rosie:1 finn:1 tilly:2"  # Sunny Desert
  mountains = "gracie:1 marty:2 luna:1 yuki:2"  # Snowy Mountains
  savanna = "mo:1 gigi:1 ziggy:1 leo:1"  # Sunny Savanna
  polar = "frost:1 poppy:2 bo:2 bella:1"  # Polar Ice
  space = "lumi:1 orbit:2 nova:1 twinkle:2"  # Starlit Space
  waterfall = "dash:0 kip:0 paddle:1 sal:2 ripple:1 nell:1"  # Word Waterfall
  orchard = "bea:1 nutmeg:1 inchy:2 hazel:1 dabble:1"  # Alphabet Orchard
  storybook = "penny:1 roxie:1 millie:1 ollie:1 mimi:1"  # Storybook Town
  grove = "dottie:1 clover:1 chip:1 rory:2"  # Discovery Grove
  canyon = "bruno:1 sunny:2 ringo:1 tucker:3 patch:1"  # Tinker Canyon
  wetlands = "hattie:2 moss:1 zip:1 benny:2"  # Rainy Wetlands
}
$want = @($Lands.Split(",") | Where-Object { $_ })  # the lands asked for, if any

foreach ($land in $plan.Keys) {  # land by land, so each land can be committed whole
  if ($want.Count -and $land -notin $want) { continue }  # not asked for this run
  $ids = @()  # the animals of this land that shipped
  foreach ($ab in $plan[$land].Split(" ")) {  # every animal of the land
    $a, $b = $ab.Split(":")  # animal id and its chosen base number
    Set-Content "$raw\$a\chosen.txt" $b  # the base every frame is drawn from (pack.py reads it)
    & $py scripts/sprites/generate.py frames $a --base $b  # draw frames still missing (skips those already cut)
    if ($LASTEXITCODE -ne 0) { "FAILED draw $a"; continue }  # the GPU job failed: leave this animal unshipped
    for ($round = 1; $round -le 3; $round++) {  # pack, then re-roll what the packer flags
      $out = & $py scripts/sprites/pack.py animal $a 2>&1  # pack every sequence into public/sprites/<animal>/
      $bad = @($out | Select-String "RE-ROLL (\S+)\.cut\.png" | ForEach-Object { $_.Matches[0].Groups[1].Value })  # flagged frame stems
      if (-not $bad.Count) { break }  # every frame passed
      "  $a round ${round}: re-rolling $($bad -join ', ')"  # log what is redrawn
      $seqs = @()  # the sequences those frames belong to
      foreach ($stem in $bad) {  # e.g. lumi_celebrate3_05
        Get-ChildItem "$raw\$a" -Recurse -Filter "$stem.*" | Remove-Item -Force  # drop the bad frame so it is redrawn
        $seqs += ($stem -replace "^${a}_", "" -replace "_\d+$", "")  # its sequence name, e.g. celebrate3
      }
      & $py scripts/sprites/generate.py frames $a --base $b --only (($seqs | Select-Object -Unique) -join ",") --seed-offset (100 * $round)  # redraw with a new seed
    }
    $out = & $py scripts/sprites/pack.py animal $a 2>&1  # final pack with the last redraws
    $left = @($out | Select-String "RE-ROLL").Count  # frames still flagged after it
    & $py scripts/sprites/pack.py mouths $a | Out-Null  # the six lip-sync mouths on the resting frame
    "SHIPPED $a (flagged frames left: $left)"  # per-animal result
    $ids += $a  # this animal ships
  }
  "LAND $land DONE $($ids -join ',')"  # the watcher's signal: add these to DRAWN_NATIVES and commit the land
}
"ALL DONE"  # the log's last line
