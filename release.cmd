@echo off
REM Double-click to release HIGHFIS to highfis.com (runs checks first).
cd /d "%~dp0"
call npm run release
echo.
pause
