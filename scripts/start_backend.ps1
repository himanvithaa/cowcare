Write-Host "========================================================" -ForegroundColor Green
Write-Host "Starting CowCare AI Flask Backend on port 5000..." -ForegroundColor Green
Write-Host "========================================================" -ForegroundColor Green
Set-Location -Path "$PSScriptRoot\.."
python backend/app.py
