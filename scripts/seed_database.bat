@echo off
echo ========================================================
echo Seeding CowCare AI Database...
echo ========================================================
cd /d "%~dp0\.."
python database/seed_data.py
pause
