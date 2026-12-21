param(
    [switch]$Update
)

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$Root = [System.IO.Path]::GetFullPath($PSScriptRoot)
$InstallDir = Join-Path $Root 'MirrorSim'
$ExePath = Join-Path $InstallDir 'MirrorSim.exe'
$ReleaseApi = 'https://api.github.com/repos/Mahcks/MirrorSim/releases/latest'
$ReleasePage = 'https://github.com/Mahcks/MirrorSim/releases/latest'

function Get-VerifiedPortableBuild {
    if ($Update -and (Get-Process -Name 'MirrorSim' -ErrorAction SilentlyContinue)) {
        throw 'Close MirrorSim before updating, then run Update-Dokkan-Mirror.cmd again.'
    }

    Write-Host 'This will download MirrorSim from the official GitHub release and verify its published SHA-256 checksum.' -ForegroundColor Yellow
    Write-Host 'The upstream Windows app is currently unsigned for Authenticode, so SmartScreen may warn when it opens.'
    $approval = Read-Host 'Continue with the download? Type YES'
    if ($approval -cne 'YES') {
        throw 'Download canceled. No receiver was installed.'
    }
    Write-Host 'Checking the latest official MirrorSim portable release...' -ForegroundColor Cyan
    $headers = @{
        'User-Agent' = 'Senzu-Ledger-Mirror-Launcher'
        'Accept' = 'application/vnd.github+json'
    }
    $release = Invoke-RestMethod -Uri $ReleaseApi -Headers $headers -TimeoutSec 30
    $zipAsset = $release.assets | Where-Object { $_.name -match '^MirrorSim-portable-.*\.zip$' } | Select-Object -First 1
    $sumAsset = $release.assets | Where-Object { $_.name -eq 'checksums.txt' } | Select-Object -First 1
    if (-not $zipAsset -or -not $sumAsset) {
        throw 'The latest GitHub release did not contain the expected portable ZIP and checksums.txt. Open the official release page: ' + $ReleasePage
    }

    $tempDir = Join-Path $Root ('.senzu-mirror-setup-' + [guid]::NewGuid().ToString('N'))
    $stageDir = Join-Path $tempDir 'unpacked'
    New-Item -ItemType Directory -Path $stageDir -Force | Out-Null
    try {
        $zipPath = Join-Path $tempDir $zipAsset.name
        $sumPath = Join-Path $tempDir 'checksums.txt'
        Invoke-WebRequest -Uri $zipAsset.browser_download_url -Headers $headers -OutFile $zipPath -TimeoutSec 180
        Invoke-WebRequest -Uri $sumAsset.browser_download_url -Headers $headers -OutFile $sumPath -TimeoutSec 30

        $expectedHash = $null
        foreach ($line in (Get-Content -LiteralPath $sumPath)) {
            if ($line -match '^\s*([0-9a-fA-F]{64})\s+\*?(.+?)\s*$') {
                if ([System.IO.Path]::GetFileName($Matches[2].Trim()) -eq $zipAsset.name) {
                    $expectedHash = $Matches[1].ToLowerInvariant()
                    break
                }
            }
        }
        if (-not $expectedHash) {
            throw 'Could not find the portable ZIP hash in the release checksums. Nothing was installed.'
        }
        $actualHash = (Get-FileHash -LiteralPath $zipPath -Algorithm SHA256).Hash.ToLowerInvariant()
        if ($actualHash -ne $expectedHash) {
            throw 'The downloaded ZIP failed the SHA-256 check. Nothing was installed.'
        }
        Write-Host 'SHA-256 verified against the official release checksums.' -ForegroundColor Green

        Add-Type -AssemblyName System.IO.Compression.FileSystem
        $stageRoot = [System.IO.Path]::GetFullPath($stageDir).TrimEnd('\') + '\'
        $archive = [System.IO.Compression.ZipFile]::OpenRead($zipPath)
        try {
            foreach ($entry in $archive.Entries) {
                if ([string]::IsNullOrWhiteSpace($entry.FullName)) { continue }
                $destination = [System.IO.Path]::GetFullPath((Join-Path $stageDir $entry.FullName))
                if (-not $destination.StartsWith($stageRoot, [System.StringComparison]::OrdinalIgnoreCase)) {
                    throw 'The release ZIP contains an unsafe path. Nothing was installed.'
                }
                if ($entry.FullName.EndsWith('/')) {
                    New-Item -ItemType Directory -Path $destination -Force | Out-Null
                    continue
                }
                $parent = Split-Path -Parent $destination
                New-Item -ItemType Directory -Path $parent -Force | Out-Null
                [System.IO.Compression.ZipFileExtensions]::ExtractToFile($entry, $destination, $true)
            }
        }
        finally {
            $archive.Dispose()
        }

        $stagedExe = Get-ChildItem -LiteralPath $stageDir -Filter 'MirrorSim.exe' -File -Recurse | Select-Object -First 1
        if (-not $stagedExe) {
            throw 'The verified ZIP did not contain MirrorSim.exe. Nothing was installed.'
        }
        New-Item -ItemType Directory -Path $InstallDir -Force | Out-Null
        Copy-Item -Path (Join-Path $stagedExe.DirectoryName '*') -Destination $InstallDir -Recurse -Force
        if (-not (Test-Path -LiteralPath $ExePath)) {
            throw 'MirrorSim.exe was not present after extraction. Check the MirrorSim folder.'
        }
        Set-Content -LiteralPath (Join-Path $InstallDir 'release-tag.txt') -Value $release.tag_name -Encoding UTF8
        Write-Host ('Installed MirrorSim ' + $release.tag_name + ' in ' + $InstallDir) -ForegroundColor Green
    }
    finally {
        $tempFull = [System.IO.Path]::GetFullPath($tempDir)
        $rootPrefix = $Root.TrimEnd('\') + '\'
        if ($tempFull.StartsWith($rootPrefix, [System.StringComparison]::OrdinalIgnoreCase) -and (Test-Path -LiteralPath $tempFull)) {
            Remove-Item -LiteralPath $tempFull -Recurse -Force
        }
    }
}

try {
    if ($Update -or -not (Test-Path -LiteralPath $ExePath)) {
        Get-VerifiedPortableBuild
    }
    Write-Host ''
    Write-Host 'MirrorSim is starting. Connect your iPhone using Control Center > Screen Mirroring.' -ForegroundColor Cyan
    Write-Host 'MirrorSim capture shortcut: Ctrl+S. Windows capture shortcut: Win+Shift+S.'
    Start-Process -FilePath $ExePath -WorkingDirectory $InstallDir
}
catch {
    Write-Host ''
    Write-Host ('Could not start the mirror: ' + $_.Exception.Message) -ForegroundColor Red
    Write-Host ''
    Read-Host 'Press Enter to close'
    exit 1
}
