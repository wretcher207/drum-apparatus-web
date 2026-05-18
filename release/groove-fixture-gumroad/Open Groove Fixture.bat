@echo off
setlocal
cd /d "%~dp0app"
where python >nul 2>nul
if %errorlevel%==0 (
  start "Groove Fixture" http://127.0.0.1:8765
  python -m http.server 8765 --bind 127.0.0.1
  exit /b
)
where py >nul 2>nul
if %errorlevel%==0 (
  start "Groove Fixture" http://127.0.0.1:8765
  py -m http.server 8765 --bind 127.0.0.1
  exit /b
)
echo Python was not found. Upload the app folder to Gumroad/Netlify/static hosting, or install Python from python.org.
pause
