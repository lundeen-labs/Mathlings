# Re-pack animals' painted frames into public/sprites/<id>/ (core sequences + the six talking mouths) from the
# frames already drawn in E:\tmp\sprites-raw, with no GPU work, several animals at once. Use after a clean
# checkout or a lost pack; draw missing frames first with ship_natives.ps1 or generate.py.
# Usage: pwsh -File scripts/sprites/repack.ps1 -Ids cammie,rosie,... [-Workers 4] [-Extras]
param([Parameter(Mandatory)][string]$Ids, [int]$Workers = 4, [switch]$Extras)  # animals, packers at once, also pack extras

$py = "$env:LOCALAPPDATA\Programs\ComfyUI\.venv\Scripts\python.exe"  # ComfyUI's Python (PIL, numpy, scipy)
Set-Location (Join-Path $PSScriptRoot "..\..")  # the repo root
$all = @($Ids.Split(",") | Where-Object { $_ })  # every animal asked for
$jobs = for ($w = 0; $w -lt $Workers; $w++) {  # one packer per share
  $mine = for ($i = $w; $i -lt $all.Count; $i += $Workers) { $all[$i] }  # every Workers-th animal from this one
  if (-not $mine) { continue }  # fewer animals than packers
  $steps = foreach ($a in $mine) {  # this share's commands, run one after another
    "& '$py' scripts/sprites/pack.py animal $a"  # core frames
    "& '$py' scripts/sprites/pack.py mouths $a"  # the lip-sync mouths
    if ($Extras) { "& '$py' scripts/sprites/pack.py extras $a" }  # the extended library and its manifest
  }
  Start-Process pwsh -ArgumentList "-NoProfile", "-Command", ($steps -join "; ") -NoNewWindow -PassThru -RedirectStandardOutput "E:\tmp\repack_$w.log"  # run the share
}
$jobs | Wait-Process  # every share done
Get-ChildItem E:\tmp\repack_*.log | Select-String "Traceback|Error|RE-ROLL" | ForEach-Object { $_.Line }  # failures and flagged frames
$missing = @($all | Where-Object { -not (Test-Path "public\sprites\$_\mouth_F.webp") })  # animals with no finished pack
"packed $($all.Count - $missing.Count)/$($all.Count); missing: $($missing -join ',')"  # the result line
