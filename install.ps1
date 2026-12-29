# Installs Senzu Ledger for the current Windows user. No admin rights needed.
#   irm https://raw.githubusercontent.com/cortinovisleonardo-del/senzu-ledger/main/install.ps1 | iex
# Replaces any older copy. Old copies go to the Recycle Bin, and only after their saved box is backed up.
& {
  $ErrorActionPreference = 'Stop'
  $ProgressPreference = 'SilentlyContinue'
  [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12

  $releases = if ($env:SENZU_RELEASES) { $env:SENZU_RELEASES } else { 'https://github.com/cortinovisleonardo-del/senzu-ledger/releases' }
  $dir = Join-Path $env:LOCALAPPDATA 'Programs\Senzu Ledger'
  $exe = Join-Path $dir 'Senzu-Ledger.exe'
  $new = Join-Path $env:TEMP 'Senzu-Ledger.download'
  $desktop = [Environment]::GetFolderPath('Desktop')
  $documents = [Environment]::GetFolderPath('MyDocuments')
  $startMenu = [Environment]::GetFolderPath('Programs')
  $shell = New-Object -ComObject WScript.Shell

  Write-Host 'Downloading Senzu Ledger...'
  $request = [Net.WebRequest]::Create("$releases/latest")
  $request.AllowAutoRedirect = $false
  $request.UserAgent = 'SenzuLedger'
  $response = $request.GetResponse()
  $version = ([string]$response.Headers['Location'] -split '/')[-1]
  $response.Close()
  if ($version -notmatch '^v[\d.]+$') { throw 'Could not find the latest release on GitHub. Nothing was changed.' }
  Invoke-WebRequest -UseBasicParsing -Uri "$releases/download/$version/Senzu-Ledger.exe" -OutFile $new

  # Older copies. Only these exact names are touched: the folders around them can hold other work.
  $roots = $desktop, $documents, $HOME, "$HOME\Desktop", "$HOME\Documents"
  $places = $roots + $env:LOCALAPPDATA + @($roots | ForEach-Object { Join-Path $_ 'SENZU' }) + (Join-Path $documents 'Senzu Shareables')
  $names = '.SenzuCommandDeck', 'Senzu-Command-Deck.exe', 'Senzu-Ledger-Shareable.exe', 'Senzu-Ledger-Portable.html'
  $oldCopies = @(
    foreach ($place in $places | Select-Object -Unique) { foreach ($name in $names) { Join-Path $place $name } }
    Join-Path $env:LOCALAPPDATA 'SenzuCommandDeck'
  ) | Where-Object { Test-Path -LiteralPath $_ }

  # Close whatever is running, or it would keep the address the saved box belongs to.
  Get-Process -Name 'Senzu-Ledger', 'Senzu-Ledger-Shareable', 'Senzu-Command-Deck' -ErrorAction SilentlyContinue | ForEach-Object {
    $_ | Stop-Process -Force -ErrorAction SilentlyContinue
    $_.WaitForExit(5000) | Out-Null
  }
  Get-CimInstance Win32_Process -Filter "Name='powershell.exe' OR Name='pwsh.exe'" |
    Where-Object { $_.ProcessId -ne $PID -and $_.CommandLine -match '-File\s.*Start-Ledger-Catalog-Service\.ps1' } |
    ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }

  # The app's own folder holds nothing of yours: the box is in the browser, backups are in Documents.
  if (Test-Path -LiteralPath $dir) { Remove-Item -LiteralPath $dir -Recurse -Force }
  New-Item -ItemType Directory -Force -Path $dir | Out-Null
  Move-Item -Force -LiteralPath $new -Destination $exe
  Set-Content -LiteralPath (Join-Path $dir 'version.txt') -Value $version -Encoding Ascii

  foreach ($place in $startMenu, $desktop) {
    $link = $shell.CreateShortcut((Join-Path $place 'Senzu Ledger.lnk'))
    $link.TargetPath = $exe
    $link.WorkingDirectory = $dir
    $link.Save()
  }
  # This folder is on the PATH of every Windows user, so "senzu" works in any terminal.
  $bin = Join-Path $env:LOCALAPPDATA 'Microsoft\WindowsApps'
  New-Item -ItemType Directory -Force -Path $bin | Out-Null
  Set-Content -LiteralPath (Join-Path $bin 'senzu.cmd') -Encoding Ascii -Value '@start "" "%LOCALAPPDATA%\Programs\Senzu Ledger\Senzu-Ledger.exe" %*'

  Write-Host "Installed $version. Type senzu in any terminal, or use the shortcut. You can close this window.`nThe app updates itself every time it opens. To quit it, right-click its icon by the clock."

  if (-not $oldCopies) {
    Start-Process $exe
    return
  }

  Write-Host "`nFound an older copy. Looking for its box..."
  Start-Process $exe -ArgumentList '--move-box'
  $resultFile = Join-Path $dir 'move-result.txt'
  $told = $false
  $result = ''
  $deadline = (Get-Date).AddMinutes(5)
  while ((Get-Date) -lt $deadline) {
    Start-Sleep -Milliseconds 500
    $result = if (Test-Path -LiteralPath $resultFile) { [string](Get-Content -LiteralPath $resultFile -Raw -ErrorAction SilentlyContinue) } else { '' }
    if ($result -like 'moved *') { break }
    if ($result -eq 'none' -and -not $told) {
      $told = $true
      Write-Host 'No old box in your default browser. If you used another one, open this file in it within 5 minutes:'
      Write-Host "  $(Join-Path $dir 'move-box.html')"
      Write-Host 'If there is no old box, press Ctrl+C. The new app is ready.'
    }
  }

  $backup = $result -replace '^moved ', ''
  if ($result -notlike 'moved *' -or -not (Test-Path -LiteralPath $backup) -or (Get-Item -LiteralPath $backup).Length -eq 0) {
    Write-Host 'No old box was found, so the old copy was left where it is:'
    $oldCopies | ForEach-Object { Write-Host "  $_" }
    return
  }
  Write-Host "Your box is in the new app. Backup: $backup"

  Add-Type -AssemblyName Microsoft.VisualBasic
  foreach ($item in $oldCopies) {
    try {
      if (Test-Path -LiteralPath $item -PathType Container) { [Microsoft.VisualBasic.FileIO.FileSystem]::DeleteDirectory($item, 'OnlyErrorDialogs', 'SendToRecycleBin') }
      else { [Microsoft.VisualBasic.FileIO.FileSystem]::DeleteFile($item, 'OnlyErrorDialogs', 'SendToRecycleBin') }
      Write-Host "Moved to the Recycle Bin: $item"
    } catch { Write-Host "Could not remove $item. Close anything using it and delete it yourself." }
  }
  Get-ChildItem -Path $desktop, $startMenu -Filter '*.lnk' -ErrorAction SilentlyContinue | ForEach-Object {
    $target = $shell.CreateShortcut($_.FullName).TargetPath
    if ($oldCopies | Where-Object { $target -eq $_ -or $target.StartsWith("$_\") }) { Remove-Item -LiteralPath $_.FullName -Force }
  }
}
