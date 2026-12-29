param(
  [string]$RootDir = (Split-Path -Parent $PSScriptRoot),
  [string]$OutputExePath = "",
  [string]$PortableHtmlPath = ""
)

$ErrorActionPreference = 'Stop'
if ([string]::IsNullOrWhiteSpace($OutputExePath)) {
  $OutputExePath = Join-Path $RootDir "Senzu-Ledger-Shareable.exe"
}
if ([string]::IsNullOrWhiteSpace($PortableHtmlPath)) {
  $PortableHtmlPath = Join-Path $RootDir "dist\Senzu-Ledger-Portable.html"
}

Write-Host "Building Senzu Ledger portable bundle..."
$nodeCmd = Get-Command node -ErrorAction SilentlyContinue
$portableScript = Join-Path $RootDir "scripts\build-portable.mjs"

if ($nodeCmd -and (Test-Path $portableScript)) {
  & $nodeCmd.Source $portableScript "--root=$RootDir" "--out=$PortableHtmlPath"
  if ($LASTEXITCODE -ne 0) { throw "Node portable build failed with exit code $LASTEXITCODE" }
} else {
  # Pure PowerShell fallback when Node.js is not installed on the target Windows PC
  $fragments = @(
    "public\js\01-state-and-catalog.js",
    "public\js\02-box-and-details.js",
    "public\js\03-team-and-synergy.js",
    "public\js\04-import-ocr-scan.js",
    "public\js\04a-add-and-catalog.js",
    "public\js\04b-live-intel.js",
    "public\js\05-training-and-init.js"
  )
  $bundleSb = New-Object System.Text.StringBuilder
  [void]$bundleSb.AppendLine("/* Generated from ordered Ledger source fragments. */")
  foreach ($rel in $fragments) {
    $full = Join-Path $RootDir $rel
    $txt = [System.IO.File]::ReadAllText($full, [System.Text.Encoding]::UTF8)
    if ($rel -eq "public\js\01-state-and-catalog.js") {
      $txt = [System.Text.RegularExpressions.Regex]::Replace($txt, '^\s*/\*[\s\S]*?\*/\s*', '')
    }
    [void]$bundleSb.AppendLine("`n// --- $($rel -replace '\\','/') ---")
    [void]$bundleSb.AppendLine($txt.TrimEnd())
  }
  $bundleCode = $bundleSb.ToString()
  $bundleOut = Join-Path $RootDir "public\js\senzu-ledger.bundle.js"
  [System.IO.File]::WriteAllText($bundleOut, $bundleCode, (New-Object System.Text.UTF8Encoding($false)))

  $rawIndex = [System.IO.File]::ReadAllText((Join-Path $RootDir "index.html"), [System.Text.Encoding]::UTF8)
  $headInner = [System.Text.RegularExpressions.Regex]::Match($rawIndex, '<head[^>]*>([\s\S]*?)</head>', 'IgnoreCase').Groups[1].Value
  $bodyInner = [System.Text.RegularExpressions.Regex]::Match($rawIndex, '<body[^>]*>([\s\S]*?)</body>', 'IgnoreCase').Groups[1].Value
  $headClean = [System.Text.RegularExpressions.Regex]::Replace($headInner, '<link[^>]+href=["'']/?css/[^"'']+["''][^>]*>\s*', '', 'IgnoreCase').Trim()
  $bodyClean = [System.IO.File]::ReadAllText((Join-Path $RootDir "index.html"), [System.Text.Encoding]::UTF8)
  $bodyClean = [System.Text.RegularExpressions.Regex]::Match($bodyClean, '<body[^>]*>([\s\S]*?)</body>', 'IgnoreCase').Groups[1].Value
  $bodyClean = [System.Text.RegularExpressions.Regex]::Replace($bodyClean, '<script[^>]+src=["'']/?js/senzu-ledger\.bundle\.js["''][^>]*></script>\s*', '', 'IgnoreCase').Trim()

  $cssFiles = Get-ChildItem (Join-Path $RootDir "public\css\*.css") | Sort-Object Name
  $cssText = ($cssFiles | ForEach-Object { "/* --- $($_.Name) --- */`n" + [System.IO.File]::ReadAllText($_.FullName, [System.Text.Encoding]::UTF8) }) -join "`n`n"

  $publicRoot = Join-Path $RootDir "public"
  $assetsMap = @{}
  Get-ChildItem $publicRoot -Recurse -File | Where-Object {
    $_.Extension -match '^\.(png|svg|webp|gif|jpg|jpeg|woff2)$'
  } | ForEach-Object {
    $relPath = $_.FullName.Substring($publicRoot.Length + 1) -replace '\\', '/'
    $ext = $_.Extension.ToLowerInvariant().TrimStart('.')
    $mime = if ($ext -eq 'svg') { 'image/svg+xml' } elseif ($ext -eq 'jpg') { 'image/jpeg' } elseif ($ext -eq 'woff2') { 'font/woff2' } else { "image/$ext" }
    $b64 = [Convert]::ToBase64String([System.IO.File]::ReadAllBytes($_.FullName))
    $assetsMap[$relPath] = "data:$mime;base64,$b64"
  }

  $assetsJson = ($assetsMap | ConvertTo-Json -Compress)
  $seedJson = (@{ exportId = "clean-$([DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds())"; mode = "clean"; exportedAt = (Get-Date).ToString("o"); seededCatalog = @() } | ConvertTo-Json -Compress)

  $cssInlined = [System.Text.RegularExpressions.Regex]::Replace($cssText, 'url\(\s*["'']?([^"'')]+)["'']?\s*\)', {
    param($m)
    $clean = ($m.Groups[1].Value -replace '^(\.\./|\./|/)+', '')
    if ($assetsMap.ContainsKey($clean)) { return 'url("' + $assetsMap[$clean] + '")' }
    return $m.Value
  }, 'IgnoreCase')
  $safeCss = [System.Text.RegularExpressions.Regex]::Replace($cssInlined, '</(style)', '<\/$1', 'IgnoreCase')
  $safeAssets = [System.Text.RegularExpressions.Regex]::Replace($assetsJson, '</(script)', '<\/$1', 'IgnoreCase')
  $safeSeed = [System.Text.RegularExpressions.Regex]::Replace($seedJson, '</(script)', '<\/$1', 'IgnoreCase')
  $safeJs = [System.Text.RegularExpressions.Regex]::Replace($bundleCode, '</(script)', '<\/$1', 'IgnoreCase')

  $portableHtml = @"
<!doctype html>
<html lang="en">
<head>
$headClean
<style id="senzu-portable-styles">
$safeCss
</style>
</head>
<body>
$bodyClean
<template id="senzu-portable-shell">$bodyClean</template>
<script id="senzu-portable-assets">window.__SENZU_PORTABLE_ASSETS__=$safeAssets;</script>
<script id="senzu-portable-seed" type="application/json">$safeSeed</script>
<script id="senzu-portable-app">
$safeJs
</script>
</body>
</html>
"@
  $outDir = Split-Path -Parent $PortableHtmlPath
  if (!(Test-Path $outDir)) { New-Item -ItemType Directory -Path $outDir -Force | Out-Null }
  [System.IO.File]::WriteAllText($PortableHtmlPath, $portableHtml, (New-Object System.Text.UTF8Encoding($false)))
}

$cscCandidates = @(
  "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe",
  "$env:WINDIR\Microsoft.NET\Framework\v4.0.30319\csc.exe"
)
$csc = $cscCandidates | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $csc) {
  throw "Built-in .NET C# compiler (csc.exe) was not found. Portable HTML is ready at: $PortableHtmlPath"
}

$launcherCs = Join-Path $RootDir "scripts\SenzuLauncher.cs"
if (!(Test-Path $launcherCs)) { throw "Missing launcher source: $launcherCs" }

$exeDir = Split-Path -Parent $OutputExePath
if (!(Test-Path $exeDir)) { New-Item -ItemType Directory -Path $exeDir -Force | Out-Null }

Write-Host "Compiling standalone EXE ($OutputExePath)..."
& $csc /nologo /optimize+ /target:winexe "/win32icon:$(Join-Path $RootDir 'scripts\senzu.ico')" "/out:$OutputExePath" "/resource:$PortableHtmlPath,SenzuLedgerPortable.html" $launcherCs
if ($LASTEXITCODE -ne 0 -or !(Test-Path $OutputExePath)) {
  throw "Failed to compile $OutputExePath"
}

Write-Host "Shareable builds updated:"
Write-Host "  Portable HTML : $PortableHtmlPath"
Write-Host "  Windows EXE   : $OutputExePath"
