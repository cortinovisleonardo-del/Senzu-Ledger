param(
  [string]$ZipPath = "",
  [string]$TargetWorkspace = "",
  [switch]$RebuildOnly
)

$ErrorActionPreference = 'Stop'

function Get-KnownFolderPathSafe([string]$SpecialFolderName, [string]$FallbackRelative) {
  try {
    $val = [Environment]::GetFolderPath($SpecialFolderName)
    if (-not [string]::IsNullOrWhiteSpace($val)) { return $val }
  } catch { }
  return (Join-Path $env:USERPROFILE $FallbackRelative)
}

function Get-DownloadsDirectory {
  try {
    $regPath = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\User Shell Folders'
    $guidVal = (Get-ItemProperty -Path $regPath -Name '{374DE290-123F-4565-9164-39C4925E467B}' -ErrorAction SilentlyContinue).'{374DE290-123F-4565-9164-39C4925E467B}'
    if (-not [string]::IsNullOrWhiteSpace($guidVal)) {
      $expanded = [Environment]::ExpandEnvironmentVariables($guidVal)
      if (Test-Path $expanded) { return $expanded }
    }
  } catch { }
  return (Join-Path $env:USERPROFILE "Downloads")
}

function Test-SenzuWorkspaceDir([string]$DirPath) {
  if ([string]::IsNullOrWhiteSpace($DirPath) -or !(Test-Path $DirPath -PathType Container)) { return $false }
  return (
    (Test-Path (Join-Path $DirPath "index.html")) -and
    (Test-Path (Join-Path $DirPath "public\js"))
  ) -or (Test-Path (Join-Path $DirPath ".SenzuCommandDeck\App"))
}

function Resolve-TargetWorkspace([string]$ExplicitWorkspace, [string]$DesktopDir, [string]$DocumentsDir) {
  if (-not [string]::IsNullOrWhiteSpace($ExplicitWorkspace)) {
    return [System.IO.Path]::GetFullPath($ExplicitWorkspace)
  }

  $candidates = New-Object 'System.Collections.Generic.List[string]'
  if (-not [string]::IsNullOrWhiteSpace($PSScriptRoot)) {
    $candidates.Add($PSScriptRoot)
    $parent = Split-Path -Parent $PSScriptRoot
    if (-not [string]::IsNullOrWhiteSpace($parent)) { $candidates.Add($parent) }
  }
  $candidates.Add($PWD.Path)
  $candidates.Add((Join-Path $DesktopDir "SENZU"))
  $candidates.Add((Join-Path $DocumentsDir "SENZU"))
  $candidates.Add((Join-Path $env:USERPROFILE "Desktop\SENZU"))
  $candidates.Add((Join-Path $env:USERPROFILE "Documents\SENZU"))
  $candidates.Add((Join-Path $env:USERPROFILE "SENZU"))

  foreach ($parentDir in @($DesktopDir, $DocumentsDir) | Select-Object -Unique) {
    if (Test-Path $parentDir -PathType Container) {
      Get-ChildItem $parentDir -Directory -ErrorAction SilentlyContinue | ForEach-Object {
        $candidates.Add($_.FullName)
      }
    }
  }

  foreach ($cand in ($candidates | Select-Object -Unique)) {
    if (Test-SenzuWorkspaceDir $cand) {
      return [System.IO.Path]::GetFullPath($cand)
    }
  }

  return (Join-Path $DesktopDir "SENZU")
}

function Test-IsSenzuZip([string]$ArchivePath) {
  try {
    Add-Type -AssemblyName System.IO.Compression.FileSystem -ErrorAction SilentlyContinue
    $zip = [System.IO.Compression.ZipFile]::OpenRead($ArchivePath)
    try {
      $hasIndex = $false
      $hasLedgerJs = $false
      foreach ($entry in $zip.Entries) {
        $norm = $entry.FullName -replace '\\', '/'
        if ($norm -match '(^|/)index\.html$') { $hasIndex = $true }
        if ($norm -match '(^|/)public/js/01-state-and-catalog\.js$') { $hasLedgerJs = $true }
        if ($hasIndex -and $hasLedgerJs) { return $true }
      }
    } finally {
      $zip.Dispose()
    }
  } catch { }
  return $false
}

function Find-LatestProjectZip([string]$DownloadsDir) {
  $searchDirs = @($DownloadsDir, $PWD.Path, $PSScriptRoot) | Where-Object { -not [string]::IsNullOrWhiteSpace($_) -and (Test-Path $_) } | Select-Object -Unique
  $allZips = foreach ($dir in $searchDirs) {
    Get-ChildItem (Join-Path $dir "*.zip") -File -ErrorAction SilentlyContinue
  }
  $sorted = $allZips | Sort-Object LastWriteTime -Descending
  foreach ($zipItem in ($sorted | Select-Object -First 15)) {
    if (Test-IsSenzuZip $zipItem.FullName) {
      return $zipItem.FullName
    }
  }
  return ""
}

function Stop-SenzuLocks {
  $stopped = $false
  try {
    Get-NetTCPConnection -LocalPort 43871 -State Listen -ErrorAction Stop | ForEach-Object {
      try { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue; $stopped = $true } catch { }
    }
  } catch {
    try {
      (netstat -ano -p TCP 2>$null | Select-String ':43871\s+.*LISTENING\s+(\d+)') | ForEach-Object {
        $procId = [int]$_.Matches[0].Groups[1].Value
        if ($procId -gt 0 -and $procId -ne $PID) { Stop-Process -Id $procId -Force -ErrorAction SilentlyContinue; $stopped = $true }
      }
    } catch { }
  }
  try {
    Get-CimInstance Win32_Process -Filter "Name='powershell.exe' OR Name='pwsh.exe'" -ErrorAction SilentlyContinue |
      Where-Object { $_.ProcessId -ne $PID -and $_.CommandLine -match 'Start-Ledger-Catalog-Service\.ps1' } |
      ForEach-Object {
        try { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue; $stopped = $true } catch { }
      }
  } catch { }
  foreach ($procName in @('Senzu-Command-Deck', 'Senzu-Ledger-Shareable')) {
    Get-Process -Name $procName -ErrorAction SilentlyContinue | ForEach-Object {
      try { Stop-Process -Id $_.Id -Force -ErrorAction SilentlyContinue; $stopped = $true } catch { }
    }
  }
  if ($stopped) { Start-Sleep -Milliseconds 400 }
}

$desktopDir = Get-KnownFolderPathSafe 'Desktop' 'Desktop'
$documentsDir = Get-KnownFolderPathSafe 'MyDocuments' 'Documents'
$downloadsDir = Get-DownloadsDirectory
$TargetWorkspace = Resolve-TargetWorkspace $TargetWorkspace $desktopDir $documentsDir
$shareablesDir = Join-Path $documentsDir "Senzu Shareables"

New-Item -ItemType Directory -Path $TargetWorkspace -Force | Out-Null
New-Item -ItemType Directory -Path $shareablesDir -Force | Out-Null

Write-Host "Target workspace : $TargetWorkspace"
Stop-SenzuLocks

if (-not $RebuildOnly) {
  if ([string]::IsNullOrWhiteSpace($ZipPath)) {
    $ZipPath = Find-LatestProjectZip $downloadsDir
  }

  if ([string]::IsNullOrWhiteSpace($ZipPath) -or !(Test-Path $ZipPath)) {
    throw "No Senzu project ZIP found in '$downloadsDir'. Download the latest project ZIP or pass -ZipPath (or -RebuildOnly to rebuild from '$TargetWorkspace')."
  }

  Write-Host "Syncing archive  : $ZipPath"
  $tmp = Join-Path $env:TEMP ("senzu-sync-" + [Guid]::NewGuid().ToString("N").Substring(0, 8))
  try {
    Expand-Archive $ZipPath -DestinationPath $tmp -Force

    # Handle nested single root folder inside exported ZIPs if present
    $srcRoot = $tmp
    $children = Get-ChildItem $tmp
    if ($children.Count -eq 1 -and $children[0].PSIsContainer -and (Test-Path (Join-Path $children[0].FullName "index.html"))) {
      $srcRoot = $children[0].FullName
    }

    # 1. Sync root web app & build scripts recursively (works across any future CSS/JS/icon additions)
    New-Item -ItemType Directory -Path (Join-Path $TargetWorkspace "public\js") -Force | Out-Null
    New-Item -ItemType Directory -Path (Join-Path $TargetWorkspace "public\css") -Force | Out-Null
    New-Item -ItemType Directory -Path (Join-Path $TargetWorkspace "public\assets") -Force | Out-Null
    New-Item -ItemType Directory -Path (Join-Path $TargetWorkspace "scripts") -Force | Out-Null

    foreach ($rootFile in @("index.html", "package.json", "ai_studio_code.ps1")) {
      $srcFile = Join-Path $srcRoot $rootFile
      if (Test-Path $srcFile) {
        Copy-Item $srcFile (Join-Path $TargetWorkspace $rootFile) -Force
      }
    }
    if (Test-Path (Join-Path $srcRoot "public\js")) {
      Copy-Item (Join-Path $srcRoot "public\js\*") (Join-Path $TargetWorkspace "public\js\") -Recurse -Force
    }
    if (Test-Path (Join-Path $srcRoot "public\css")) {
      Copy-Item (Join-Path $srcRoot "public\css\*") (Join-Path $TargetWorkspace "public\css\") -Recurse -Force
    }
    if (Test-Path (Join-Path $srcRoot "public\*.png")) {
      Copy-Item (Join-Path $srcRoot "public\*.png") (Join-Path $TargetWorkspace "public\") -Force
    }
    if (Test-Path (Join-Path $srcRoot "public\assets")) {
      Get-ChildItem (Join-Path $srcRoot "public\assets") | Where-Object { $_.Name -ne 'aistudio' } | ForEach-Object {
        Copy-Item $_.FullName (Join-Path $TargetWorkspace "public\assets\") -Recurse -Force
      }
    }
    if (Test-Path (Join-Path $srcRoot "scripts")) {
      Copy-Item (Join-Path $srcRoot "scripts\*") (Join-Path $TargetWorkspace "scripts\") -Recurse -Force
    }
  } finally {
    Remove-Item $tmp -Recurse -Force -ErrorAction SilentlyContinue
  }
}

# 2. Build Portable HTML + standalone Windows EXE inside $TargetWorkspace (safe regardless of caller PWD)
$portableOut = Join-Path $TargetWorkspace "Senzu-Ledger-Portable.html"
$exeOut = Join-Path $TargetWorkspace "Senzu-Ledger-Shareable.exe"
$builderPs1 = Join-Path $TargetWorkspace "scripts\Build-Shareable-EXE.ps1"

Push-Location $TargetWorkspace
try {
  powershell.exe -NoProfile -ExecutionPolicy Bypass -File $builderPs1 -RootDir $TargetWorkspace -OutputExePath $exeOut -PortableHtmlPath $portableOut
  if ($LASTEXITCODE -ne 0) { throw "Build-Shareable-EXE.ps1 failed with exit code $LASTEXITCODE" }

  Copy-Item $portableOut (Join-Path $shareablesDir "Senzu-Ledger-Portable.html") -Force
  Copy-Item $exeOut (Join-Path $shareablesDir "Senzu-Ledger-Shareable.exe") -Force

  # 3. Also sync .SenzuCommandDeck\App & rebuild Senzu-Command-Deck.exe if installed locally
  $deckCandidates = @(
    (Join-Path $TargetWorkspace ".SenzuCommandDeck\App"),
    (Join-Path $documentsDir ".SenzuCommandDeck\App"),
    (Join-Path $desktopDir ".SenzuCommandDeck\App"),
    (Join-Path $env:LOCALAPPDATA ".SenzuCommandDeck\App")
  ) | Select-Object -Unique

  foreach ($deckApp in $deckCandidates) {
    if (!(Test-Path $deckApp)) { continue }
    New-Item -ItemType Directory -Path (Join-Path $deckApp "js") -Force | Out-Null
    New-Item -ItemType Directory -Path (Join-Path $deckApp "css") -Force | Out-Null
    New-Item -ItemType Directory -Path (Join-Path $deckApp "assets") -Force | Out-Null

    Copy-Item (Join-Path $TargetWorkspace "index.html") (Join-Path $deckApp "index.html") -Force
    Copy-Item (Join-Path $TargetWorkspace "public\js\*") (Join-Path $deckApp "js\") -Recurse -Force
    Copy-Item (Join-Path $TargetWorkspace "public\css\*") (Join-Path $deckApp "css\") -Recurse -Force
    Copy-Item (Join-Path $TargetWorkspace "public\*.png") $deckApp -Force -ErrorAction SilentlyContinue
    if (Test-Path (Join-Path $TargetWorkspace "scripts\Start-Ledger-Catalog-Service.ps1")) {
      Copy-Item (Join-Path $TargetWorkspace "scripts\Start-Ledger-Catalog-Service.ps1") (Join-Path $deckApp "Start-Ledger-Catalog-Service.ps1") -Force
    }
    if (Test-Path (Join-Path $TargetWorkspace "scripts\Build-Ledger-JavaScript.ps1")) {
      Copy-Item (Join-Path $TargetWorkspace "scripts\Build-Ledger-JavaScript.ps1") (Join-Path $deckApp "Build-Ledger-JavaScript.ps1") -Force
    }
    Get-ChildItem (Join-Path $TargetWorkspace "public\assets") | Where-Object { $_.Name -ne 'aistudio' } | ForEach-Object {
      Copy-Item $_.FullName (Join-Path $deckApp "assets\") -Recurse -Force
    }
  }

  $rebuildCmd = Join-Path $TargetWorkspace "Rebuild-Senzu-Shareable.cmd"
  if ((Test-Path (Join-Path $TargetWorkspace ".SenzuCommandDeck\App")) -and (Test-Path $rebuildCmd)) {
    & $rebuildCmd --no-pause
  }
} finally {
  Pop-Location
}

# 4. Run the port-43871 helper from %LOCALAPPDATA%\SenzuCommandDeck so it never locks .SenzuCommandDeck\App
$sourceServicePath = Join-Path $TargetWorkspace "scripts\Start-Ledger-Catalog-Service.ps1"
if (Test-Path $sourceServicePath) {
  $serviceRuntimeDir = Join-Path $env:LOCALAPPDATA "SenzuCommandDeck"
  New-Item -ItemType Directory -Path $serviceRuntimeDir -Force | Out-Null
  $runtimeServicePath = Join-Path $serviceRuntimeDir "Start-Ledger-Catalog-Service.ps1"
  Copy-Item $sourceServicePath $runtimeServicePath -Force

  Start-Process -FilePath "powershell.exe" -ArgumentList @(
    "-NoProfile",
    "-ExecutionPolicy", "Bypass",
    "-File", ('"' + $runtimeServicePath + '"'),
    "-Port", "43871"
  ) -WorkingDirectory $serviceRuntimeDir -WindowStyle Hidden | Out-Null
  Start-Sleep -Milliseconds 600
  try {
    $health = Invoke-RestMethod -Uri "http://127.0.0.1:43871/api/health" -TimeoutSec 3 -ErrorAction Stop
    if ($health.paginated) {
      Write-Host "Catalog service  : running on http://127.0.0.1:43871 (multi-page enabled)"
    }
  } catch { }
}

Write-Host ""
Write-Host "All shareable outputs and installed .SenzuCommandDeck\App refreshed in:"
Write-Host "  $TargetWorkspace"
Write-Host "  $shareablesDir"
