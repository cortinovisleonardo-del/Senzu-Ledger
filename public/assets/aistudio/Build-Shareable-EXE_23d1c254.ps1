param([string]$OutputExePath)

$ErrorActionPreference = 'Stop'
$sourceRoot = [System.IO.Path]::GetFullPath($PSScriptRoot)
$installRoot = [System.IO.Path]::GetFullPath((Split-Path -Parent $sourceRoot))
$workRoot = Join-Path $env:TEMP 'SenzuCommandDeck-build'
$stage = Join-Path $workRoot ('exe-stage-' + [Guid]::NewGuid().ToString('N'))
$bundle = Join-Path $workRoot ('senzu-bundle-' + [Guid]::NewGuid().ToString('N') + '.zip')
$compiledExe = Join-Path $workRoot ('Senzu-Command-Deck-' + [Guid]::NewGuid().ToString('N') + '.exe')
$shareRoot = Join-Path ([Environment]::GetFolderPath('MyDocuments')) 'Senzu Shareables'
$outputExe = if ([string]::IsNullOrWhiteSpace($OutputExePath)) { Join-Path $shareRoot 'Senzu-Command-Deck.exe' } else { [System.IO.Path]::GetFullPath($OutputExePath) }
$outputRoot = Split-Path -Parent $outputExe
$icon = Join-Path $sourceRoot 'Senzu-Command-Deck.ico'
$bootstrap = Join-Path $sourceRoot 'ShareBootstrap.cs'
$ledgerJsBuilder = Join-Path $sourceRoot 'Build-Ledger-JavaScript.ps1'
$ledgerJsBundle = Join-Path $sourceRoot 'js\senzu-ledger.bundle.js'
$airdropBuilder = Join-Path $sourceRoot 'Build-AirDrop-Handoff.ps1'
$mouseBridgeBuilder = Join-Path $sourceRoot 'SenzuMouseBridge\Build.ps1'
$mouseBridgeBuildOutput = Join-Path $sourceRoot 'SenzuMouseBridge\.build-cache\SenzuMouseBridge.exe'
$skip = @(
    'Senzu-Command-Deck.exe', 'Senzu-Command-Deck-Portable.zip', 'Senzu Command Deck.lnk',
    '.senzu-bundle-hash', 'bootstrap.log',
    'Create-Portable-Share.cmd', 'Create-Portable-Share.ps1',
    'Install-Relocatable-Shortcut.cmd', 'Install-Relocatable-Shortcut.ps1'
)

if (-not (Test-Path -LiteralPath $icon -PathType Leaf) -or -not (Test-Path -LiteralPath $bootstrap -PathType Leaf)) {
    throw 'The app icon or self-extractor source is missing.'
}
if (-not (Test-Path -LiteralPath $ledgerJsBuilder -PathType Leaf)) {
    throw 'The Ledger JavaScript bundle builder is missing.'
}
& $ledgerJsBuilder
if (-not (Test-Path -LiteralPath $ledgerJsBundle -PathType Leaf)) {
    throw 'The Ledger JavaScript runtime bundle was not created.'
}
if (Test-Path -LiteralPath $mouseBridgeBuilder -PathType Leaf) {
    $powerShell = Join-Path $env:WINDIR 'System32\WindowsPowerShell\v1.0\powershell.exe'
    if (-not (Test-Path -LiteralPath $powerShell)) { throw 'Windows PowerShell is unavailable to build the phone-control bridge.' }
    & $powerShell -NoProfile -ExecutionPolicy Bypass -File $mouseBridgeBuilder -OutputExePath $mouseBridgeBuildOutput
    if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $mouseBridgeBuildOutput -PathType Leaf)) {
        throw 'The phone-control bridge could not be built, so the shareable installer was not packaged.'
    }
}
if (Test-Path -LiteralPath $airdropBuilder -PathType Leaf) {
    $powerShell = Join-Path $env:WINDIR 'System32\WindowsPowerShell\v1.0\powershell.exe'
    if (-not (Test-Path -LiteralPath $powerShell)) { throw 'Windows PowerShell is unavailable to build the AirDrop handoff.' }
    & $powerShell -NoProfile -ExecutionPolicy Bypass -File $airdropBuilder
    if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath (Join-Path $sourceRoot 'SenzuAirDropHandoff.exe') -PathType Leaf)) {
        throw 'The AirDrop handoff could not be built, so the shareable installer was not packaged.'
    }
}
if (-not (Test-Path -LiteralPath $shareRoot -PathType Container)) { New-Item -ItemType Directory -Path $shareRoot | Out-Null }
if (-not (Test-Path -LiteralPath $outputRoot -PathType Container)) { New-Item -ItemType Directory -Path $outputRoot | Out-Null }
$workRoot = [System.IO.Path]::GetFullPath($workRoot)
$stage = [System.IO.Path]::GetFullPath($stage)
$bundle = [System.IO.Path]::GetFullPath($bundle)
if (-not $stage.StartsWith($workRoot + [System.IO.Path]::DirectorySeparatorChar, [System.StringComparison]::OrdinalIgnoreCase) -or
    -not $bundle.StartsWith($workRoot + [System.IO.Path]::DirectorySeparatorChar, [System.StringComparison]::OrdinalIgnoreCase)) {
    throw 'Refusing to create the executable build outside the app work folder.'
}

New-Item -ItemType Directory -Path $stage | Out-Null
try {
    Get-ChildItem -LiteralPath $sourceRoot -Force | ForEach-Object {
        if ($_.Name -in $skip) { return }
        $destination = Join-Path $stage $_.Name
        if ($_.Name -eq 'SenzuMouseBridge' -and $_.PSIsContainer) {
            New-Item -ItemType Directory -Path $destination | Out-Null
            Get-ChildItem -LiteralPath $_.FullName -Force | Where-Object { $_.Name -ne '.build-cache' } | ForEach-Object {
                Copy-Item -LiteralPath $_.FullName -Destination $destination -Recurse -Force
            }
        }
        else { Copy-Item -LiteralPath $_.FullName -Destination $destination -Recurse -Force }
    }

    if (Test-Path -LiteralPath $mouseBridgeBuildOutput -PathType Leaf) {
        Copy-Item -LiteralPath $mouseBridgeBuildOutput -Destination (Join-Path $stage 'SenzuMouseBridge\SenzuMouseBridge.exe') -Force
    }

    Compress-Archive -Path (Join-Path $stage '*') -DestinationPath $bundle -CompressionLevel Optimal
    $compiler = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
    if (-not (Test-Path -LiteralPath $compiler)) { $compiler = Join-Path $env:WINDIR 'Microsoft.NET\Framework\v4.0.30319\csc.exe' }
    if (-not (Test-Path -LiteralPath $compiler)) { throw 'The built-in .NET Framework C# compiler is unavailable on this PC.' }

    $compilerArgs = @(
        '/nologo', '/target:winexe', '/platform:anycpu', '/optimize+',
        '/reference:System.Windows.Forms.dll', '/reference:System.Drawing.dll', '/reference:System.IO.Compression.dll',
        ('/resource:' + $bundle + ',SenzuBundle.zip'),
        ('/win32icon:' + $icon),
        ('/out:' + $compiledExe),
        $bootstrap
    )
    & $compiler $compilerArgs
    if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $compiledExe -PathType Leaf)) {
        throw ('The self-extracting executable could not be compiled (compiler exit code ' + $LASTEXITCODE + ').')
    }
    Copy-Item -LiteralPath $compiledExe -Destination $outputExe -Force
    $sizeMb = [Math]::Round((Get-Item -LiteralPath $outputExe).Length / 1MB, 1)
    Write-Host "Single-file Senzu launcher created: $outputExe ($sizeMb MB)"
}
finally {
    foreach ($path in @($stage, $bundle, $compiledExe)) {
        $fullPath = [System.IO.Path]::GetFullPath($path)
        if ($fullPath.StartsWith($workRoot + [System.IO.Path]::DirectorySeparatorChar, [System.StringComparison]::OrdinalIgnoreCase) -and (Test-Path -LiteralPath $fullPath)) {
            Remove-Item -LiteralPath $fullPath -Recurse -Force
        }
    }
}
