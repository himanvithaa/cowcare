@echo off
echo ========================================================
echo Starting CowCare AI Flask Backend on port 5000...
echo ========================================================
cd /d "%~dp0\.."
python backend/app.py
pause
