Write-Host "========================================================" -ForegroundColor Yellow
Write-Host "Running CowCare AI Automated Test Suite..." -ForegroundColor Yellow
Write-Host "========================================================" -ForegroundColor Yellow
Set-Location -Path "$PSScriptRoot\.."
python -m pytest tests/test_backend.py -v
