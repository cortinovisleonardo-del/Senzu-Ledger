$ErrorActionPreference = 'Stop'

$sourceRoot = [System.IO.Path]::GetFullPath($PSScriptRoot)
$jsRoot = Join-Path $sourceRoot 'js'
$outputPath = Join-Path $jsRoot 'senzu-ledger.bundle.js'

$parts = New-Object 'System.Collections.Generic.List[string]'
foreach ($fixed in @('01-state-and-catalog.js', '02-box-and-details.js', '03-team-and-synergy.js', '04-import-ocr-scan.js')) {
    $parts.Add($fixed)
}

# Dynamically include all 04a-*, 04b-*, etc. fragments in sorted order
$subParts = Get-ChildItem -LiteralPath $jsRoot -Filter '04*.js' -File -ErrorAction SilentlyContinue |
    Where-Object { $_.Name -ne '04-import-ocr-scan.js' } |
    Sort-Object Name |
    ForEach-Object { $_.Name }
foreach ($sub in $subParts) {
    if (-not $parts.Contains($sub)) { $parts.Add($sub) }
}

if (-not $parts.Contains('04a-add-and-catalog.js')) { $parts.Add('04a-add-and-catalog.js') }
if (-not $parts.Contains('04b-live-intel.js')) { $parts.Add('04b-live-intel.js') }
$parts.Add('05-training-and-init.js')

$contents = New-Object 'System.Collections.Generic.List[string]'
foreach ($name in $parts) {
    $path = Join-Path $jsRoot $name
    if (-not (Test-Path -LiteralPath $path -PathType Leaf)) {
        throw "Cannot build the Ledger runtime; source fragment is missing: $path"
    }
    $contents.Add([System.IO.File]::ReadAllText($path, [System.Text.Encoding]::UTF8))
}

$bundle = "/* Generated from the ordered Ledger source fragments. Edit the numbered source files, then run Build-Ledger-JavaScript.ps1. */`r`n" + [string]::Join("`r`n", $contents.ToArray())
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllText($outputPath, $bundle, $utf8NoBom)
Write-Host "Built Ledger JavaScript runtime: $outputPath ($($parts.Count) fragments)"
