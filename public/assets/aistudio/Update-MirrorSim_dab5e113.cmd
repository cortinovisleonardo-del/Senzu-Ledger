@echo off
setlocal
set "SCRIPT=%~dp0Start-MirrorSim.ps1"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%SCRIPT%" -Update
if errorlevel 1 pause
endlocal

