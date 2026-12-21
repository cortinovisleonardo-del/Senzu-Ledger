$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName PresentationFramework

$androidRoot = Join-Path $PSScriptRoot 'AndroidMirror'
$scrcpyExe = Join-Path $androidRoot 'scrcpy.exe'
$adbExe = Join-Path $androidRoot 'adb.exe'
$noConsole = Join-Path $androidRoot 'scrcpy-noconsole.vbs'

function Show-AndroidMessage {
    param([string]$Title, [string]$Message)
    [System.Windows.MessageBox]::Show($Message, $Title, [System.Windows.MessageBoxButton]::OK, [System.Windows.MessageBoxImage]::Information) | Out-Null
}

if (-not (Test-Path -LiteralPath $scrcpyExe) -or -not (Test-Path -LiteralPath $adbExe) -or -not (Test-Path -LiteralPath $noConsole)) {
    Show-AndroidMessage 'Android mirror is missing' 'The bundled Android mirror files are incomplete. Repair Senzu from the launcher EXE, then try again.'
    exit 1
}

try {
    $deviceOutput = @(& $adbExe devices -l 2>&1 | ForEach-Object { [string]$_ })
    $adbExitCode = $LASTEXITCODE
    if ($adbExitCode -ne 0) {
        Show-AndroidMessage 'Android connection could not be checked' (($deviceOutput -join [Environment]::NewLine) + [Environment]::NewLine + [Environment]::NewLine + 'Reconnect the phone and try again.')
        exit 1
    }

    $authorized = @()
    $unauthorized = @()
    foreach ($line in $deviceOutput) {
        if ($line -match '^([^\s]+)\s+device(?:\s|$)') { $authorized += $matches[1] }
        elseif ($line -match '^([^\s]+)\s+unauthorized(?:\s|$)') { $unauthorized += $matches[1] }
    }

    if ($authorized.Count -eq 0) {
        if ($unauthorized.Count -gt 0) {
            Show-AndroidMessage 'Approve this PC on your phone' 'Unlock the Android phone and approve the USB debugging prompt, then click Mirror Android again.'
        }
        else {
            Show-AndroidMessage 'Connect your Android phone' 'Enable Developer options > USB debugging, connect the phone using a USB data cable, unlock it, then click Mirror Android again. For a wireless setup, pair ADB over Wi-Fi first.'
        }
        exit 0
    }

    if ($authorized.Count -gt 1) {
        Show-AndroidMessage 'More than one Android device is connected' 'Leave one authorized Android device connected, then click Mirror Android again.'
        exit 0
    }

    $arguments = '//B //NoLogo "' + $noConsole + '" --window-title "Senzu Android Mirror" --always-on-top --stay-awake --max-size=1920 --max-fps=60'
    Start-Process -FilePath (Join-Path $env:WINDIR 'System32\wscript.exe') -ArgumentList $arguments -WorkingDirectory $androidRoot
}
catch {
    Show-AndroidMessage 'Android mirror could not start' ($_.Exception.Message + [Environment]::NewLine + [Environment]::NewLine + 'Reconnect the phone and check that USB debugging is enabled.')
    exit 1
}
