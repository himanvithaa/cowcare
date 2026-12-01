@echo off
echo ========================================================
echo Launching CowCare AI Full-Stack Platform...
echo ========================================================
cd /d "%~dp0\.."

start "CowCare AI Backend (Port 5000)" cmd /k "python backend/app.py"
start "CowCare AI Frontend (Port 5173)" cmd /k "cd frontend && npm run dev"

echo Both Backend (http://localhost:5000) and Frontend (http://localhost:5173) are booting!
echo Browser will be accessible at http://localhost:5173
timeout /t 5
start http://localhost:5173
pause
