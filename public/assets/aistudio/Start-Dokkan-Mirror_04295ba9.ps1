$ErrorActionPreference = 'Stop'
$mirrorExe = Join-Path $PSScriptRoot 'MirrorSim\MirrorSim.exe'
$setupCmd = Join-Path $PSScriptRoot 'Start-MirrorSim.cmd'

if (Test-Path -LiteralPath $mirrorExe) {
    Write-Host 'Starting the free local MirrorSim receiver. No Store app or subscription is used.' -ForegroundColor Cyan
    Write-Host 'In MirrorSim, click Start listening, then choose MirrorSim under iPhone > Control Center > Screen Mirroring.'
    Write-Host 'For screenshots, use Win+Shift+S or MirrorSim Ctrl+S.'
    Start-Process -FilePath $mirrorExe -WorkingDirectory (Split-Path -Parent $mirrorExe)
    exit 0
}

if (Test-Path -LiteralPath $setupCmd) {
    Write-Host 'MirrorSim is not present. Starting its checksum-verified open-source setup.' -ForegroundColor Yellow
    Start-Process -FilePath $setupCmd
    exit 0
}

Write-Error 'MirrorSim files are missing. Keep the MirrorSim folder and Start-MirrorSim.cmd beside this launcher.'
