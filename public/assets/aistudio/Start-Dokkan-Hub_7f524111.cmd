@echo off
setlocal
set "SCRIPT=%~dp0Start-Dokkan-Hub.ps1"
powershell.exe -NoProfile -ExecutionPolicy Bypass -STA -File "%SCRIPT%"
if errorlevel 1 pause
endlocal
