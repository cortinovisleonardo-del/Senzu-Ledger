$ErrorActionPreference = 'Stop'

$sourceRoot = [System.IO.Path]::GetFullPath($PSScriptRoot)
$jsRoot = Join-Path $sourceRoot 'js'
$outputPath = Join-Path $jsRoot 'senzu-ledger.bundle.js'
$parts = @(
    '01-state-and-catalog.js',
    '02-box-and-details.js',
    '03-team-and-synergy.js',
    '04-import-ocr-scan.js',
    '04a-add-and-catalog.js',
    '05-training-and-init.js'
)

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
Write-Host "Built Ledger JavaScript runtime: $outputPath"
