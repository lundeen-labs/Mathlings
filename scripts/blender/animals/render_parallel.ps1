# Render animals' app frames with several Blender processes at once, so the GPU always has a frame to draw.
# One Blender renders a frame in about 1 s on the GPU but spends the rest of each frame on CPU-only work (the
# Freestyle ink line, the scene update, saving), leaving the card 2-7% busy (measured 2026-12-08); N processes
# overlap that CPU work. Then packs every animal into public/sprites/<id>/ and the per-land contact sheets.
# Usage: pwsh -File scripts/blender/animals/render_parallel.ps1 -Ids bruno,sunny,... [-Workers 6]
param([Parameter(Mandatory)][string]$Ids, [int]$Workers = 6)  # the animals, and how many Blender processes at once

$blender = "E:\tools\blender\blender-4.5.17-windows-x64\blender.exe"  # Blender 4.5 LTS
$py = "$env:LOCALAPPDATA\Programs\ComfyUI\.venv\Scripts\python.exe"  # a Python with PIL and numpy, for pack.py
Set-Location (Join-Path $PSScriptRoot "..\..\..")  # the repo root
$all = $Ids.Split(",") | Where-Object { $_ }  # every animal asked for
$slices = 0..($Workers - 1) | ForEach-Object { $w = $_; ($all | Where-Object { [array]::IndexOf($all, $_) % $Workers -eq $w }) -join "," }  # round-robin share per worker
$jobs = foreach ($s in $slices | Where-Object { $_ }) {  # one Blender per non-empty share
  Start-Process $blender -ArgumentList "-b", "--factory-startup", "-P", "scripts/blender/animals/build.py", "--", "--ids", $s, "--set", "app" -NoNewWindow -PassThru -RedirectStandardOutput "E:\tmp\render_$($s.Split(',')[0]).log"  # render this share's frames
}
$jobs | Wait-Process  # every share finished
Get-ChildItem E:\tmp\render_*.log | Select-String "\[animals\]|Traceback|Error:" | ForEach-Object { $_.Line }  # per-animal timings and any failure
& $py scripts/blender/animals/pack.py --app --ids $Ids  # pack all of them into public/sprites and the land sheets
"ALL RENDERED"  # last line
