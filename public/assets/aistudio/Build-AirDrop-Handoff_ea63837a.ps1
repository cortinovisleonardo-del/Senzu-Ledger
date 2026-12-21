$ErrorActionPreference = 'Stop'
$source = Join-Path $PSScriptRoot 'AirDropHandoff.cs'
$output = Join-Path $PSScriptRoot 'SenzuAirDropHandoff.exe'
$work = Join-Path $env:TEMP ('SenzuAirDropHandoff-' + [Guid]::NewGuid().ToString('N'))
$compiled = Join-Path $work 'SenzuAirDropHandoff.exe'
$compiler = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
if (-not (Test-Path -LiteralPath $compiler)) { $compiler = Join-Path $env:WINDIR 'Microsoft.NET\Framework\v4.0.30319\csc.exe' }
if (-not (Test-Path -LiteralPath $source -PathType Leaf)) { throw 'AirDrop handoff source file is missing.' }
if (-not (Test-Path -LiteralPath $compiler -PathType Leaf)) { throw 'The built-in .NET Framework C# compiler is unavailable on this PC.' }

New-Item -ItemType Directory -Path $work | Out-Null
try {
    & $compiler @('/nologo', '/target:winexe', '/platform:anycpu', '/optimize+', '/reference:System.Windows.Forms.dll', '/reference:System.Drawing.dll', ('/out:' + $compiled), $source)
    if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $compiled -PathType Leaf)) { throw ('AirDrop handoff compilation failed (compiler exit code ' + $LASTEXITCODE + ').') }
    Copy-Item -LiteralPath $compiled -Destination $output -Force
    Write-Host "AirDrop handoff is ready: $output"
}
finally {
    if (Test-Path -LiteralPath $work) { Remove-Item -LiteralPath $work -Recurse -Force }
}
