@echo off
cd /d "%~dp0"

echo Starting Local WiFi Trivia...
echo.
echo Keep this window open while you play.
echo Host page: http://localhost:5173/host
echo.

start "" "http://localhost:5173/host"
cmd /c npm run dev

pause
