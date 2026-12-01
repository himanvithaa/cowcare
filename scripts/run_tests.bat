@echo off
echo ========================================================
echo Running CowCare AI Automated Test Suite...
echo ========================================================
cd /d "%~dp0\.."
python -m pytest tests/test_backend.py -v
pause
