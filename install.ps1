# Installs or updates Senzu Ledger for the current Windows user. No admin rights needed.
#   irm https://raw.githubusercontent.com/cortinovisleonardo-del/senzu-ledger/main/install.ps1 | iex
# Your box lives in the browser's storage, which this script never touches.
& {
  $ErrorActionPreference = 'Stop'
  $ProgressPreference = 'SilentlyContinue'
  [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12

  $url = 'https://github.com/cortinovisleonardo-del/senzu-ledger/releases/latest/download/Senzu-Ledger.exe'
  $dir = Join-Path $env:LOCALAPPDATA 'Programs\Senzu Ledger'
  $exe = Join-Path $dir 'Senzu-Ledger.exe'
  $new = "$exe.download"

  New-Item -ItemType Directory -Force -Path $dir | Out-Null
  Write-Host 'Downloading Senzu Ledger...'
  Invoke-WebRequest -UseBasicParsing -Uri $url -OutFile $new

  # A running copy locks the file. Only the installed copy is closed.
  Get-Process -Name 'Senzu-Ledger' -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq $exe } | ForEach-Object {
    $_ | Stop-Process -Force
    $_.WaitForExit(5000) | Out-Null
  }
  Move-Item -Force -Path $new -Destination $exe

  $shell = New-Object -ComObject WScript.Shell
  foreach ($place in 'Programs', 'Desktop') {
    $link = $shell.CreateShortcut((Join-Path ([Environment]::GetFolderPath($place)) 'Senzu Ledger.lnk'))
    $link.TargetPath = $exe
    $link.WorkingDirectory = $dir
    $link.Save()
  }

  Write-Host 'Installed. Open Senzu Ledger from the Start menu or the desktop.'
  Write-Host 'Run the same command again any time to update.'
}
