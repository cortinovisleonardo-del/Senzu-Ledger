param([string]$OutputZipPath)

$ErrorActionPreference = 'Stop'
$sourceRoot = [System.IO.Path]::GetFullPath($PSScriptRoot)
$shareRoot = Join-Path ([Environment]::GetFolderPath('MyDocuments')) 'Senzu Shareables'
$outputZip = if ([string]::IsNullOrWhiteSpace($OutputZipPath)) { Join-Path $shareRoot 'Senzu-Mac.zip' } else { [System.IO.Path]::GetFullPath($OutputZipPath) }
$outputRoot = Split-Path -Parent $outputZip
$workRoot = Join-Path $env:TEMP 'SenzuMacPackage-build'
$stage = Join-Path $workRoot ('mac-stage-' + [Guid]::NewGuid().ToString('N'))
$tempZip = Join-Path $workRoot ('Senzu-Mac-' + [Guid]::NewGuid().ToString('N') + '.zip')
$bundleRoot = Join-Path $stage 'Senzu-Mac'
$appRoot = Join-Path $bundleRoot 'Senzu Ledger.app'
$appContents = Join-Path $appRoot 'Contents'
$appResources = Join-Path $appContents 'Resources'
$appMacOS = Join-Path $appContents 'MacOS'
$appFiles = @(
    'index.html', 'dokkan.css', 'dokkan.js',
    'SenzuPointer.png', 'SenzuPointer-CapsuleBlue.png', 'SenzuPointer-NamekGreen.png',
    'SenzuPointer-SaiyanGold.png', 'SenzuPointer-FriezaPurple.png',
    'SenzuPointer-MajinPink.png', 'SenzuPointer-KaiTeal.png'
)
$rootFiles = @(
    'LICENSE.txt', 'MAC-README.md', 'Start-Senzu-Mac.command',
    'Open-iPhone-Mirroring.command', 'Start-Android-Mirror.command'
)

if (-not (Test-Path -LiteralPath $workRoot -PathType Container)) { New-Item -ItemType Directory -Path $workRoot | Out-Null }
if (-not (Test-Path -LiteralPath $outputRoot -PathType Container)) { New-Item -ItemType Directory -Path $outputRoot | Out-Null }
$workRoot = [System.IO.Path]::GetFullPath($workRoot)
$stage = [System.IO.Path]::GetFullPath($stage)
$tempZip = [System.IO.Path]::GetFullPath($tempZip)
$workPrefix = $workRoot.TrimEnd([System.IO.Path]::DirectorySeparatorChar) + [System.IO.Path]::DirectorySeparatorChar
if (-not $stage.StartsWith($workPrefix, [System.StringComparison]::OrdinalIgnoreCase) -or
    -not $tempZip.StartsWith($workPrefix, [System.StringComparison]::OrdinalIgnoreCase)) {
    throw 'Refusing to build the Mac package outside the temporary work folder.'
}

New-Item -ItemType Directory -Path $appResources -Force | Out-Null
New-Item -ItemType Directory -Path $appMacOS -Force | Out-Null
foreach ($name in $appFiles) {
    $source = Join-Path $sourceRoot $name
    if (-not (Test-Path -LiteralPath $source -PathType Leaf)) { throw "Mac package file is missing: $name" }
    Copy-Item -LiteralPath $source -Destination $appResources -Force
}
foreach ($name in $rootFiles) {
    $source = Join-Path $sourceRoot $name
    if (-not (Test-Path -LiteralPath $source -PathType Leaf)) { throw "Mac package file is missing: $name" }
    Copy-Item -LiteralPath $source -Destination $bundleRoot -Force
}
$info = @'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>CFBundleName</key><string>Senzu Ledger</string>
  <key>CFBundleDisplayName</key><string>Senzu Ledger</string>
  <key>CFBundleIdentifier</key><string>com.senzu.ledger</string>
  <key>CFBundleExecutable</key><string>SenzuLedger</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleVersion</key><string>1.0.0</string>
  <key>CFBundleShortVersionString</key><string>1.0.0</string>
</dict></plist>
'@
$launcher = @'
#!/bin/sh
set -eu
RESOURCES="$(cd "$(dirname "$0")/../Resources" && pwd)"
open "$RESOURCES/index.html"
'@
[System.IO.File]::WriteAllText((Join-Path $appContents 'Info.plist'), $info, [System.Text.UTF8Encoding]::new($false))
[System.IO.File]::WriteAllText((Join-Path $appMacOS 'SenzuLedger'), $launcher, [System.Text.UTF8Encoding]::new($false))

$zipStream = $null
$archive = $null
try {
    Add-Type -AssemblyName System.IO.Compression
    $zipStream = [System.IO.File]::Open($tempZip, [System.IO.FileMode]::CreateNew, [System.IO.FileAccess]::ReadWrite, [System.IO.FileShare]::None)
    $archive = New-Object System.IO.Compression.ZipArchive($zipStream, [System.IO.Compression.ZipArchiveMode]::Create, $false)
    foreach ($file in Get-ChildItem -LiteralPath $bundleRoot -File -Recurse) {
        $relative = $file.FullName.Substring($bundleRoot.Length).TrimStart([System.IO.Path]::DirectorySeparatorChar) -replace '\\', '/'
        $entry = $archive.CreateEntry('Senzu-Mac/' + $relative, [System.IO.Compression.CompressionLevel]::Optimal)
        $unixMode = if ($file.Extension -eq '.command' -or $file.Name -eq 'SenzuLedger') { 33261 } else { 33188 }
        $modeBits = [uint32]([long]$unixMode * 65536L)
        $entry.ExternalAttributes = [System.BitConverter]::ToInt32([System.BitConverter]::GetBytes($modeBits), 0)
        $input = [System.IO.File]::OpenRead($file.FullName)
        $output = $entry.Open()
        try { $input.CopyTo($output) }
        finally { $output.Dispose(); $input.Dispose() }
    }
}
finally {
    if ($archive -ne $null) { $archive.Dispose() }
    elseif ($zipStream -ne $null) { $zipStream.Dispose() }
}

try {
    Copy-Item -LiteralPath $tempZip -Destination $outputZip -Force
    $sizeMb = [Math]::Round((Get-Item -LiteralPath $outputZip).Length / 1MB, 1)
    Write-Host "Mac-compatible Senzu package created: $outputZip ($sizeMb MB)"
}
finally {
    foreach ($path in @($stage, $tempZip)) {
        $full = [System.IO.Path]::GetFullPath($path)
        if ($full.StartsWith($workPrefix, [System.StringComparison]::OrdinalIgnoreCase) -and (Test-Path -LiteralPath $full)) {
            Remove-Item -LiteralPath $full -Recurse -Force
        }
    }
}
