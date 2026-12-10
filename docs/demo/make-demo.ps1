# Builds the README screenshots from FAKE demo data (no real account involved).
# Usage (PowerShell):  .\docs\demo\make-demo.ps1
$ErrorActionPreference = 'Stop'
$root = Resolve-Path (Join-Path $PSScriptRoot '..\..')
$template = Get-Content -Raw -Encoding utf8 (Join-Path $root 'skills\uploads-cleaner\templates\report.html')
$edge = @(
  "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
  "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe"
) | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $edge) { throw 'Microsoft Edge not found' }

function New-Shot($lang, $kind, $filter, $out) {
  $data = Get-Content -Raw -Encoding utf8 (Join-Path $PSScriptRoot "demo-$kind.json") | ConvertFrom-Json
  $data.lang = $lang
  $json = $data | ConvertTo-Json -Depth 6 -Compress
  $html = $template.Replace('const DATA = null; // UPLOADS_CLEANER_DATA', "const DATA = $json;")
  if ($filter) { $html = $html.Replace("render();`n</script>", "filter = '$filter'; render();`n</script>") }
  $tmp = Join-Path $env:TEMP "uploads-cleaner-demo-$lang-$kind.html"
  [IO.File]::WriteAllText($tmp, $html, [Text.UTF8Encoding]::new($false))
  $png = Join-Path $root "docs\images\$out"
  $edgeArgs = @('--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-color-profile=srgb',
    '--window-size=1200,860', "`"--screenshot=$png`"", "`"file:///$($tmp -replace '\\','/')`"")
  Start-Process -FilePath $edge -ArgumentList $edgeArgs -Wait -WindowStyle Hidden
  Write-Host "ok  $out"
}

New-Shot 'en' 'analysis' 'doubt'   'analysis-en.png'
New-Shot 'fr' 'analysis' 'doubt'   'analysis-fr.png'
New-Shot 'en' 'result'   'deleted' 'result-en.png'
New-Shot 'fr' 'result'   'deleted' 'result-fr.png'
