$ErrorActionPreference = 'Stop'
$stateFile = Join-Path $PSScriptRoot 'app-path.txt'
$logFile = Join-Path $PSScriptRoot 'launcher.log'
$target = ''
if (Test-Path -LiteralPath $stateFile) { $target = [System.IO.File]::ReadAllText($stateFile).Trim() }

function Write-SenzuLaunchLog([string]$Message) {
    try { [System.IO.File]::AppendAllText($logFile, ('[' + (Get-Date -Format 's') + '] ' + $Message + [Environment]::NewLine), [System.Text.UTF8Encoding]::new($false)) } catch { }
}

Write-SenzuLaunchLog ('Launcher started; target=' + $target)

try {
    if (-not ('SenzuLaunchConsoleWindow' -as [type])) {
        Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class SenzuLaunchConsoleWindow {
    [DllImport("kernel32.dll")] public static extern IntPtr GetConsoleWindow();
    [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr handle, int command);
}
"@
    }
    $consoleHandle = [SenzuLaunchConsoleWindow]::GetConsoleWindow()
    if ($consoleHandle -ne [IntPtr]::Zero) { [SenzuLaunchConsoleWindow]::ShowWindow($consoleHandle, 0) | Out-Null }
}
catch { Write-SenzuLaunchLog ('Console hide skipped: ' + $_.Exception.Message) }

function Get-SenzuLaunchTarget([string]$Path) {
    if (-not $Path) { return $null }
    if (Test-Path -LiteralPath $Path -PathType Container) {
        $script = Join-Path $Path 'Start-Dokkan-Hub.ps1'
        if (Test-Path -LiteralPath $script -PathType Leaf) { return [PSCustomObject]@{ File = $script; Working = $Path; Kind = 'Hub' } }
        return $null
    }
    if (-not (Test-Path -LiteralPath $Path -PathType Leaf)) { return $null }
    $extension = [System.IO.Path]::GetExtension($Path).ToLowerInvariant()
    if ($extension -eq '.exe') { return [PSCustomObject]@{ File = $Path; Working = Split-Path -Parent $Path; Kind = 'Exe' } }
    if ($extension -eq '.cmd') { return [PSCustomObject]@{ File = $Path; Working = Split-Path -Parent $Path; Kind = 'Cmd' } }
    if ($extension -eq '.ps1') { return [PSCustomObject]@{ File = $Path; Working = Split-Path -Parent $Path; Kind = 'Hub' } }
    return $null
}

$launch = Get-SenzuLaunchTarget $target
if (-not $launch) {
    Write-SenzuLaunchLog 'Stored target was invalid; showing file picker.'
    Add-Type -AssemblyName System.Windows.Forms
    $picker = New-Object System.Windows.Forms.OpenFileDialog
    $picker.Title = 'Find the moved Senzu Command Deck file'
    $picker.Filter = 'Senzu Command Deck executable|Senzu-Command-Deck.exe|Hub launcher|Start-Dokkan-Hub.cmd'
    $picker.CheckFileExists = $true
    $picker.Multiselect = $false
    $picker.InitialDirectory = [Environment]::GetFolderPath('MyDocuments')
    if ($picker.ShowDialog() -ne [System.Windows.Forms.DialogResult]::OK) { Write-SenzuLaunchLog 'File picker cancelled.'; exit 0 }
    $target = $picker.FileName
    $launch = Get-SenzuLaunchTarget $target
    if (-not $launch) {
        [System.Windows.Forms.MessageBox]::Show('Choose Senzu-Command-Deck.exe or Start-Dokkan-Hub.cmd.', 'Senzu Command Deck', [System.Windows.Forms.MessageBoxButtons]::OK, [System.Windows.Forms.MessageBoxIcon]::Warning) | Out-Null
        exit 1
    }
    [System.IO.File]::WriteAllText($stateFile, $target, [System.Text.UTF8Encoding]::new($false))
}

try {
    Write-SenzuLaunchLog ('Resolved kind=' + $launch.Kind + '; file=' + $launch.File)
    if ($launch.Kind -eq 'Hub') {
        Set-Location -LiteralPath $launch.Working
        Write-SenzuLaunchLog 'Invoking the hub script in this PowerShell process.'
        & $launch.File
        Write-SenzuLaunchLog 'Hub script returned.'
    }
    else {
        Start-Process -FilePath $launch.File -WorkingDirectory $launch.Working | Out-Null
        Write-SenzuLaunchLog 'Started the selected executable or command file.'
    }
}
catch {
    $log = Join-Path $PSScriptRoot 'launcher.log'
    try { [System.IO.File]::AppendAllText($log, ('[' + (Get-Date -Format 's') + '] ' + ($_ | Out-String) + [Environment]::NewLine), [System.Text.UTF8Encoding]::new($false)) } catch { }
    Add-Type -AssemblyName System.Windows.Forms
    [System.Windows.Forms.MessageBox]::Show('Senzu Command Deck could not open.' + [Environment]::NewLine + [Environment]::NewLine + $_.Exception.Message + [Environment]::NewLine + [Environment]::NewLine + 'Details were saved to launcher.log in the hidden Documents support folder.', 'Senzu Command Deck', [System.Windows.Forms.MessageBoxButtons]::OK, [System.Windows.Forms.MessageBoxIcon]::Error) | Out-Null
    exit 1
}
