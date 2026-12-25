@echo off
cd /d "%~dp0"
curl.exe --silent --fail --max-time 2 http://127.0.0.1:5174/editar/textos >nul
if not errorlevel 1 (
    start "" "http://127.0.0.1:5174/?ver=karlita"
    exit /b
)
echo Deja abierta esta ventana mientras revisas el regalo.
call npm.cmd run dev -- --open "/?ver=karlita"
if errorlevel 1 pause
