@echo off
title Rivazza
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js was not found.
  echo Install the LTS version from https://nodejs.org and open this file again.
  pause
  exit /b 1
)

rem npm writes this file last, so an interrupted install is repeated.
if not exist "node_modules\.package-lock.json" (
  echo First start: installing. This takes a minute or two...
  call npm install --no-audit --no-fund
  if errorlevel 1 (
    echo.
    echo The install failed. Check your internet connection and open this file again.
    pause
    exit /b 1
  )
)

echo.
echo The dashboard opens in your browser. Keep this window open while you drive.
echo.
set RIVAZZA_OPEN=1
call npm run dev
pause
