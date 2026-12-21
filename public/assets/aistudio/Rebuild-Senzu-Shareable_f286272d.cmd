@echo off
setlocal
set "NO_PAUSE="
if /I "%~1"=="--no-pause" set "NO_PAUSE=1"
set "BUILDER=%~dp0.SenzuCommandDeck\App\Build-Shareable-EXE.ps1"
set "OUTPUT_EXE=%~dp0Senzu-Command-Deck.exe"
set "SHAREABLE_EXE=%USERPROFILE%\Documents\Senzu Shareables\Senzu-Command-Deck.exe"
if not exist "%BUILDER%" (
  echo Senzu build script not found:
  echo %BUILDER%
  if not defined NO_PAUSE pause
  exit /b 2
)
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%BUILDER%" -OutputExePath "%OUTPUT_EXE%"
set "BUILD_EXIT=%ERRORLEVEL%"
if not "%BUILD_EXIT%"=="0" (
  echo.
  echo Senzu build failed. The required installer was not confirmed as updated.
  if not defined NO_PAUSE pause
  exit /b %BUILD_EXIT%
)
if not exist "%OUTPUT_EXE%" (
  echo.
  echo Build reported success, but the expected EXE is missing:
  echo %OUTPUT_EXE%
  if not defined NO_PAUSE pause
  exit /b 1
)
echo.
echo Updated Senzu installer / repair EXE:
echo %OUTPUT_EXE%
if not exist "%USERPROFILE%\Documents\Senzu Shareables" mkdir "%USERPROFILE%\Documents\Senzu Shareables"
copy /Y "%OUTPUT_EXE%" "%SHAREABLE_EXE%" >nul
if errorlevel 1 (
  echo.
  echo The workspace EXE was updated, but the Shareables copy could not be refreshed:
  echo %SHAREABLE_EXE%
  if not defined NO_PAUSE pause
  exit /b 3
)
echo Shareable copy also updated:
echo %SHAREABLE_EXE%
if not defined NO_PAUSE pause
exit /b 0
